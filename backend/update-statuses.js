const mongoose = require('./auth-service/node_modules/mongoose');

async function run() {
  await mongoose.connect('mongodb://0.0.0.0:27017/global_connect');
  const db = mongoose.connection.db;

  // Under Review (pending_review) - 5 companies
  const underReview = ['mediabox', 'urbanmove', 'vrworld', 'spacedeck', 'agromart'];
  const r1 = await db.collection('companies').updateMany(
    { companyAlias: { $in: underReview } },
    { $set: { verificationStatus: 'pending_review', isVerified: false, updatedAt: new Date() } }
  );
  console.log('Under review: ' + r1.modifiedCount);

  // Verification in progress - 3 companies
  const inProgress = ['blockledger', 'wearables-lab', 'gamecraft'];
  const r2 = await db.collection('companies').updateMany(
    { companyAlias: { $in: inProgress } },
    { $set: { verificationStatus: 'verification_in_progress', isVerified: false, updatedAt: new Date() } }
  );
  console.log('In progress: ' + r2.modifiedCount);

  // Rejected - 3 companies
  const rejected = ['chatbotiq', 'ecofleet', 'automate-x'];
  const r3 = await db.collection('companies').updateMany(
    { companyAlias: { $in: rejected } },
    { $set: { verificationStatus: 'rejected', isVerified: false, verificationNotes: 'Incomplete documentation submitted. Please resubmit with valid registration certificate.', updatedAt: new Date() } }
  );
  console.log('Rejected: ' + r3.modifiedCount);

  // Blocked - 2 companies
  const blocked = ['swiftpay', 'propwise'];
  const r4 = await db.collection('companies').updateMany(
    { companyAlias: { $in: blocked } },
    { $set: { isBlocked: true, verificationStatus: 'verified', isVerified: true, updatedAt: new Date() } }
  );
  console.log('Blocked: ' + r4.modifiedCount);

  // Block some candidates
  const blockedCands = ['manoj-shetty', 'bhavna-parekh'];
  const r5 = await db.collection('candidates').updateMany(
    { globalAlias: { $in: blockedCands } },
    { $set: { isBlocked: true, updatedAt: new Date() } }
  );
  console.log('Blocked candidates: ' + r5.modifiedCount);

  // Inactive candidates
  const inactiveCands = ['shreya-mishra'];
  const r6 = await db.collection('candidates').updateMany(
    { globalAlias: { $in: inactiveCands } },
    { $set: { isActive: false, updatedAt: new Date() } }
  );
  console.log('Inactive candidates: ' + r6.modifiedCount);

  console.log('Done!');
  await mongoose.disconnect();
}

run().catch(e => { console.error(e); process.exit(1); });
