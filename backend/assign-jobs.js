const mongoose = require('./auth-service/node_modules/mongoose');

async function run() {
  await mongoose.connect('mongodb://0.0.0.0:27017/global_connect');
  const db = mongoose.connection.db;

  const employees = await db.collection('employees').find({ accessRoles: 'recruiter' }).toArray();
  const companies = await db.collection('companies').find({}).toArray();
  const jobs = await db.collection('jobs').find({ postedByRecruiterId: 'seed-recruiter' }).toArray();

  const compById = {};
  companies.forEach(c => { compById[c._id.toString()] = c; });

  // Group recruiters by companyId
  const recruitersByCompany = {};
  employees.forEach(e => {
    if (!recruitersByCompany[e.companyId]) recruitersByCompany[e.companyId] = [];
    recruitersByCompany[e.companyId].push(e);
  });

  let updated = 0;
  let removed = 0;

  for (const job of jobs) {
    const compRecruiters = recruitersByCompany[job.companyId];
    if (!compRecruiters || compRecruiters.length === 0) {
      // No recruiter for this company — delete the job and its applications
      await db.collection('applications').deleteMany({ jobId: job._id });
      await db.collection('jobs').deleteOne({ _id: job._id });
      removed++;
      continue;
    }

    // Pick a recruiter (round-robin by index)
    const recruiter = compRecruiters[updated % compRecruiters.length];
    await db.collection('jobs').updateOne(
      { _id: job._id },
      { $set: {
        postedByRecruiterId: recruiter._id.toString(),
        recruiterName: recruiter.name,
        recruiterTitle: '',
        recruiterTeamName: '',
        updatedAt: new Date()
      }}
    );
    updated++;
  }

  // Report
  const remaining = await db.collection('jobs').countDocuments({ postedByRecruiterId: { $ne: 'seed-recruiter' } });
  const appCount = await db.collection('applications').countDocuments({});

  console.log('Assigned ' + updated + ' jobs to actual recruiters');
  console.log('Removed ' + removed + ' jobs (no recruiter for company)');
  console.log('Remaining jobs: ' + remaining);
  console.log('Remaining applications: ' + appCount);

  // Show which recruiters have jobs
  const activeJobs = await db.collection('jobs').find({ status: 'active' }).toArray();
  const recruiterJobCount = {};
  for (const j of activeJobs) {
    const emp = employees.find(e => e._id.toString() === j.postedByRecruiterId);
    if (emp) {
      const key = emp.candidateAlias + ' @ ' + (compById[emp.companyId] || {}).companyAlias;
      recruiterJobCount[key] = (recruiterJobCount[key] || 0) + 1;
    }
  }
  console.log('\nRecruiters with open requisitions:');
  Object.entries(recruiterJobCount).sort((a,b) => b[1]-a[1]).forEach(([k,v]) => console.log('  ' + k + ': ' + v + ' jobs'));

  await mongoose.disconnect();
}

run().catch(e => { console.error(e); process.exit(1); });
