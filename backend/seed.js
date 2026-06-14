const mongoose = require('./auth-service/node_modules/mongoose');
const bcrypt = require('./auth-service/node_modules/bcryptjs');
const fs = require('fs');
const path = require('path');

async function seed() {
  await mongoose.connect('mongodb://0.0.0.0:27017/global_connect');
  console.log('Connected to MongoDB');
  
  const db = mongoose.connection.db;
  const credDir = path.join(__dirname, '..', 'credentials');
  
  const candidateHash = await bcrypt.hash('Candidate@2026', 12);
  const companyHash = await bcrypt.hash('Company@2026', 12);
  console.log('Passwords hashed');
  
  const candidates = JSON.parse(fs.readFileSync(path.join(credDir, 'candidates.json'), 'utf8'));
  const companies = JSON.parse(fs.readFileSync(path.join(credDir, 'companies.json'), 'utf8'));
  const jobs = JSON.parse(fs.readFileSync(path.join(credDir, 'jobs.json'), 'utf8'));
  const applications = JSON.parse(fs.readFileSync(path.join(credDir, 'applications.json'), 'utf8'));
  console.log(`Files loaded: ${candidates.length} candidates, ${companies.length} companies, ${jobs.length} jobs, ${applications.length} applications`);
  
  // --- Candidates ---
  const candidateDocs = candidates.map(c => {
    const { password, ...rest } = c;
    return {
      ...rest,
      passwordHash: candidateHash,
      trustScore: Math.floor(Math.random() * 30) + 50,
      isActive: true,
      isBlocked: false,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  });
  
  await db.collection('candidates').deleteMany({ passwordHash: candidateHash });
  const candResult = await db.collection('candidates').insertMany(candidateDocs);
  console.log(`Inserted ${candResult.insertedCount} candidates`);
  
  const aliasToId = {};
  const insertedCands = await db.collection('candidates').find({ passwordHash: candidateHash }).toArray();
  insertedCands.forEach(c => { aliasToId[c.globalAlias] = c._id.toString(); });
  
  // --- Companies ---
  const companyDocs = companies.map(c => {
    const { password, ...rest } = c;
    return {
      ...rest,
      passwordHash: companyHash,
      isPasswordReset: false,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  });
  
  await db.collection('companies').deleteMany({ passwordHash: companyHash });
  const compResult = await db.collection('companies').insertMany(companyDocs);
  console.log(`Inserted ${compResult.insertedCount} companies`);
  
  const companyMap = {};
  const insertedComps = await db.collection('companies').find({ passwordHash: companyHash }).toArray();
  insertedComps.forEach(c => { companyMap[c.companyAlias] = { id: c._id.toString(), name: c.name }; });
  
  // --- Jobs ---
  const jobDocs = jobs.map(j => {
    const comp = companyMap[j.companyAlias] || { id: '', name: j.companyName };
    const { companyAlias, recruiterAlias, ...rest } = j;
    return {
      ...rest,
      companyId: comp.id,
      companyName: comp.name,
      postedByRecruiterId: 'seed-recruiter',
      recruiterName: 'Seed Recruiter',
      recruiterTitle: '',
      recruiterTeamName: '',
      recruiterDepartment: '',
      recruiterAbout: '',
      branchId: '',
      branchName: '',
      createdAt: new Date(Date.now() - Math.floor(Math.random() * 30) * 86400000),
      updatedAt: new Date()
    };
  });
  
  await db.collection('jobs').deleteMany({ postedByRecruiterId: 'seed-recruiter' });
  const jobResult = await db.collection('jobs').insertMany(jobDocs);
  console.log(`Inserted ${jobResult.insertedCount} jobs`);
  
  const insertedJobs = await db.collection('jobs').find({ postedByRecruiterId: 'seed-recruiter' }).toArray();
  
  // --- Applications ---
  const appDocs = [];
  const seen = new Set();
  
  for (const a of applications) {
    const job = insertedJobs[a.jobIndex];
    if (!job) { console.log(`WARN: no job at index ${a.jobIndex}`); continue; }
    const candId = aliasToId[a.candidateAlias];
    if (!candId) { console.log(`WARN: no candidate ${a.candidateAlias}`); continue; }
    
    const key = job._id.toString() + '|' + candId;
    if (seen.has(key)) continue;
    seen.add(key);
    
    appDocs.push({
      jobId: job._id,
      candidateId: candId,
      resumeScore: a.resumeScore,
      matchedSkills: a.matchedSkills,
      missingSkills: a.missingSkills,
      status: a.status,
      createdAt: new Date(Date.now() - Math.floor(Math.random() * 15) * 86400000),
      updatedAt: new Date()
    });
  }
  
  const candIds = Object.values(aliasToId);
  await db.collection('applications').deleteMany({ candidateId: { $in: candIds } });
  if (appDocs.length > 0) {
    const appResult = await db.collection('applications').insertMany(appDocs);
    console.log(`Inserted ${appResult.insertedCount} applications`);
  }
  
  console.log('\nSeed complete!');
  await mongoose.disconnect();
}

seed().catch(e => { console.error(e); process.exit(1); });
