require 'rails_helper'

describe Labels::UpdateService do
  let(:account) { create(:account) }
  let(:conversation) { create(:conversation, account: account) }
  let(:label) { create(:label, account: account) }
  let(:contact) { conversation.contact }

  before do
    conversation.update!(label_list: [label.title])
    contact.update!(label_list: [label.title])
  end

  describe '#perform' do
    it 'updates associated conversations/contacts labels' do
      expect(conversation.label_list).to eq([label.title])
      expect(contact.label_list).to eq([label.title])

      described_class.new(
        new_label_title: 'updated-label-title',
        old_label_title: label.title,
        account_id: account.id
      ).perform

      expect(conversation.reload.label_list).to eq(['updated-label-title'])
      expect(contact.reload.label_list).to eq(['updated-label-title'])
    end

    it 'dispatches conversation.updated so open conversations receive the new title' do
      allow(Rails.configuration.dispatcher).to receive(:dispatch)

      described_class.new(
        new_label_title: 'updated-label-title',
        old_label_title: label.title,
        account_id: account.id
      ).perform

      expect(Rails.configuration.dispatcher).to have_received(:dispatch).with(
        Conversation::CONVERSATION_UPDATED,
        kind_of(Time),
        hash_including(conversation: conversation)
      )
    end

    it 'preserves other labels on the conversation when renaming one' do
      other_label = create(:label, account: account, title: 'keep-me')
      conversation.update!(label_list: [label.title, other_label.title])

      described_class.new(
        new_label_title: 'updated-label-title',
        old_label_title: label.title,
        account_id: account.id
      ).perform

      expect(conversation.reload.label_list).to match_array(%w[updated-label-title keep-me])
    end
  end
end
