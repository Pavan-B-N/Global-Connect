const mongoose = require('./auth-service/node_modules/mongoose');
const fs = require('fs');
const path = require('path');

async function run() {
  await mongoose.connect('mongodb://0.0.0.0:27017/global_connect');
  const db = mongoose.connection.db;

  const recruiters = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'credentials', 'recruiters.json'), 'utf8'));
  console.log(`Loaded ${recruiters.length} recruiters`);

  // Build lookup maps
  const candidates = await db.collection('candidates').find({}).toArray();
  const companies = await db.collection('companies').find({}).toArray();

  const candByAlias = {};
  candidates.forEach(c => { candByAlias[c.globalAlias] = c; });

  const compByAlias = {};
  companies.forEach(c => { compByAlias[c.companyAlias] = c; });

  const employeeDocs = [];
  for (const r of recruiters) {
    const cand = candByAlias[r.candidateAlias];
    const comp = compByAlias[r.companyAlias];
    if (!cand) { console.log(`WARN: candidate ${r.candidateAlias} not found`); continue; }
    if (!comp) { console.log(`WARN: company ${r.companyAlias} not found`); continue; }

    employeeDocs.push({
      companyId: comp._id.toString(),
      candidateId: cand._id.toString(),
      candidateAlias: r.candidateAlias,
      name: r.candidateName,
      email: r.candidateEmail,
      companyEmail: r.companyEmail,
      accessRoles: r.accessRoles,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    });
  }

  // Remove existing seed employees
  const candIds = employeeDocs.map(e => e.candidateId);
  await db.collection('employees').deleteMany({ candidateId: { $in: candIds } });

  if (employeeDocs.length > 0) {
    const result = await db.collection('employees').insertMany(employeeDocs);
    console.log(`Inserted ${result.insertedCount} employee/recruiter records`);
  }

  console.log('Done!');
  await mongoose.disconnect();
}

run().catch(e => { console.error(e); process.exit(1); });
