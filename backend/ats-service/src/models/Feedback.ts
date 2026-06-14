import mongoose, { Schema } from 'mongoose';

const FeedbackSchema = new Schema({}, { strict: false, collection: 'feedbacks' });

export const Feedback = mongoose.model('Feedback', FeedbackSchema);
