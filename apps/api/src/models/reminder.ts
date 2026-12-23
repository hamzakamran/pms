import { model, Schema } from 'mongoose';

/** Records which reminders have gone out, so none is sent twice. */
type ReminderRecord = {
  /** Made from the record, its date and the number of days ahead. */
  _id: string;
  /** When a run started sending it. */
  claimedAt: Date;
  sentAt?: Date;
};

const reminderSchema = new Schema<ReminderRecord>({
  _id: { type: String, required: true },
  claimedAt: { type: Date, required: true },
  sentAt: Date,
});

export const ReminderModel = model('Reminder', reminderSchema);
