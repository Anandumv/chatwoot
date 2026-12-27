class Labels::UpdateService
  pattr_initialize [:new_label_title!, :old_label_title!, :account_id!]

  def perform
    tagged_conversations.find_in_batches do |conversation_batch|
      conversation_batch.each do |conversation|
        # Assign via label_list= so dirty tracking fires conversation.updated for open UIs.
        # label_list.remove/add mutates in place without marking the attribute dirty.
        conversation.update!(label_list: renamed_label_list(conversation.label_list))
      end
    end

    tagged_contacts.find_in_batches do |contact_batch|
      contact_batch.each do |contact|
        contact.update!(label_list: renamed_label_list(contact.label_list))
      end
    end
  end

  private

  def renamed_label_list(labels)
    labels.map { |title| title == old_label_title ? new_label_title : title }
  end

  def tagged_conversations
    account.conversations.tagged_with(old_label_title)
  end

  def tagged_contacts
    account.contacts.tagged_with(old_label_title)
  end

  def account
    @account ||= Account.find(account_id)
  end
end
