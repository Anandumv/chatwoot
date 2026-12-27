# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Message do
  describe 'attachment availability when message.created is dispatched' do
    let(:account) { create(:account) }
    let(:inbox) { create(:inbox, account: account) }
    let(:conversation) { create(:conversation, account: account, inbox: inbox) }
    let(:user) { create(:user, account: account) }
    let(:uploaded_file) { Rack::Test::UploadedFile.new(Rails.root.join('spec/assets/avatar.png'), 'image/png') }

    def blob_exists_on_message_created
      exists = nil
      allow(Rails.configuration.dispatcher).to receive(:dispatch).and_wrap_original do |original, event_name, timestamp, data, async = false|
        if event_name == 'message.created'
          blob = data[:message].attachments.find { |attachment| attachment.file.attached? }&.file&.blob
          exists = blob.service.exist?(blob.key) if blob
        end
        original.call(event_name, timestamp, data, async)
      end
      yield
      exists
    end

    it 'uploads io attachments to storage before dispatching message.created' do
      params = ActionController::Parameters.new(content: 'image', attachments: [uploaded_file])

      exists = blob_exists_on_message_created do
        Messages::MessageBuilder.new(user, conversation, params).perform
      end

      expect(exists).to be(true)
    end

    it 'uploads attachments added in the same transaction before dispatching message.created' do
      exists = blob_exists_on_message_created do
        ActiveRecord::Base.transaction do
          message = conversation.messages.create!(account: account, inbox: inbox, message_type: :incoming, content: 'image')
          attachment = message.attachments.create!(account_id: account.id, file_type: :image)
          attachment.file.attach(io: Rails.root.join('spec/assets/avatar.png').open, filename: 'avatar.png', content_type: 'image/png')
        end
      end

      expect(exists).to be(true)
    end

    it 'keeps already uploaded direct-upload blobs readable when message.created is dispatched' do
      blob = ActiveStorage::Blob.create_and_upload!(
        io: Rails.root.join('spec/assets/avatar.png').open,
        filename: 'avatar.png',
        content_type: 'image/png'
      )

      params = ActionController::Parameters.new(content: 'image', attachments: [blob.signed_id])

      exists = blob_exists_on_message_created do
        Messages::MessageBuilder.new(user, conversation, params).perform
      end

      expect(exists).to be(true)
    end

    it 'still dispatches message.created for text-only messages' do
      dispatched = false
      allow(Rails.configuration.dispatcher).to receive(:dispatch).and_wrap_original do |original, event_name, timestamp, data, async = false|
        dispatched = true if event_name == 'message.created'
        original.call(event_name, timestamp, data, async)
      end

      Messages::MessageBuilder.new(user, conversation, ActionController::Parameters.new(content: 'hello')).perform

      expect(dispatched).to be(true)
    end
  end
end
