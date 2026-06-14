const mongoose = require('./auth-service/node_modules/mongoose');

async function run() {
  await mongoose.connect('mongodb://0.0.0.0:27017/global_connect');
  const db = mongoose.connection.db;

  // Get Vikram's employee record and CloudNine company
  const vikramEmp = await db.collection('employees').findOne({ candidateAlias: 'vikram-reddy' });
  const cloudnine = await db.collection('companies').findOne({ companyAlias: 'cloudnine' });
  if (!vikramEmp || !cloudnine) { console.log('ERROR: missing vikram or cloudnine'); process.exit(1); }

  const companyId = cloudnine._id.toString();
  const recruiterId = vikramEmp._id.toString();

  // Create 5 more jobs for Vikram (total will be 7)
  const newJobs = [
    {
      companyId, companyName: 'CloudNine Technologies',
      postedByRecruiterId: recruiterId, recruiterName: 'Vikram Reddy',
      title: 'Senior Kubernetes Engineer',
      description: 'Lead our Kubernetes platform team. Design multi-cluster architectures, implement service mesh, and build self-healing infrastructure. Deep K8s expertise required.',
      location: 'Bangalore, Karnataka, India', jobType: 'full-time',
      salaryMin: 3000000, salaryMax: 4500000, salaryCurrency: 'INR',
      requiredSkills: ['kubernetes', 'docker', 'terraform', 'aws', 'linux', 'python', 'ci/cd', 'git', 'helm'],
      experienceMin: 5, experienceMax: 10, status: 'active', isActive: true,
      recruiterTitle: '', recruiterTeamName: '', recruiterDepartment: '', recruiterAbout: '',
      branchId: '', branchName: '',
      createdAt: new Date(Date.now() - 5 * 86400000), updatedAt: new Date()
    },
    {
      companyId, companyName: 'CloudNine Technologies',
      postedByRecruiterId: recruiterId, recruiterName: 'Vikram Reddy',
      title: 'AWS Solutions Architect',
      description: 'Design and implement cloud architectures for enterprise clients. Lead migration projects, optimize costs, and establish best practices for multi-account AWS environments.',
      location: 'Hyderabad, Telangana, India', jobType: 'full-time',
      salaryMin: 3200000, salaryMax: 5000000, salaryCurrency: 'INR',
      requiredSkills: ['aws', 'terraform', 'docker', 'kubernetes', 'python', 'linux', 'ci/cd', 'git', 'system design', 'cloudformation'],
      experienceMin: 6, experienceMax: 12, status: 'active', isActive: true,
      recruiterTitle: '', recruiterTeamName: '', recruiterDepartment: '', recruiterAbout: '',
      branchId: '', branchName: '',
      createdAt: new Date(Date.now() - 10 * 86400000), updatedAt: new Date()
    },
    {
      companyId, companyName: 'CloudNine Technologies',
      postedByRecruiterId: recruiterId, recruiterName: 'Vikram Reddy',
      title: 'Site Reliability Engineer',
      description: 'Ensure 99.99% uptime for our cloud platform. Build monitoring, alerting, and auto-remediation systems. On-call rotation and incident management experience required.',
      location: 'Bangalore, Karnataka, India', jobType: 'full-time',
      salaryMin: 2500000, salaryMax: 3800000, salaryCurrency: 'INR',
      requiredSkills: ['linux', 'docker', 'kubernetes', 'aws', 'prometheus', 'python', 'git', 'ci/cd', 'terraform'],
      experienceMin: 4, experienceMax: 8, status: 'active', isActive: true,
      recruiterTitle: '', recruiterTeamName: '', recruiterDepartment: '', recruiterAbout: '',
      branchId: '', branchName: '',
      createdAt: new Date(Date.now() - 7 * 86400000), updatedAt: new Date()
    },
    {
      companyId, companyName: 'CloudNine Technologies',
      postedByRecruiterId: recruiterId, recruiterName: 'Vikram Reddy',
      title: 'Python DevOps Automation Engineer',
      description: 'Build automation tools and CI/CD pipelines. Develop infrastructure-as-code modules, deployment scripts, and self-service platforms for development teams.',
      location: 'Remote', jobType: 'remote',
      salaryMin: 2000000, salaryMax: 3200000, salaryCurrency: 'INR',
      requiredSkills: ['python', 'docker', 'aws', 'terraform', 'jenkins', 'linux', 'git', 'ci/cd', 'ansible'],
      experienceMin: 3, experienceMax: 6, status: 'active', isActive: true,
      recruiterTitle: '', recruiterTeamName: '', recruiterDepartment: '', recruiterAbout: '',
      branchId: '', branchName: '',
      createdAt: new Date(Date.now() - 3 * 86400000), updatedAt: new Date()
    },
    {
      companyId, companyName: 'CloudNine Technologies',
      postedByRecruiterId: recruiterId, recruiterName: 'Vikram Reddy',
      title: 'Cloud Security Engineer',
      description: 'Implement security controls across our cloud infrastructure. Design IAM policies, network security, and compliance automation for SOC2 and ISO27001.',
      location: 'Bangalore, Karnataka, India', jobType: 'full-time',
      salaryMin: 2800000, salaryMax: 4200000, salaryCurrency: 'INR',
      requiredSkills: ['aws', 'docker', 'linux', 'python', 'terraform', 'ci/cd', 'git', 'kubernetes'],
      experienceMin: 4, experienceMax: 8, status: 'active', isActive: true,
      recruiterTitle: '', recruiterTeamName: '', recruiterDepartment: '', recruiterAbout: '',
      branchId: '', branchName: '',
      createdAt: new Date(Date.now() - 12 * 86400000), updatedAt: new Date()
    }
  ];

  const jobResult = await db.collection('jobs').insertMany(newJobs);
  const insertedJobIds = Object.values(jobResult.insertedIds);
  console.log('Inserted ' + insertedJobIds.length + ' new jobs for Vikram');

  // Get all candidates to create applications
  const candidates = await db.collection('candidates').find({ isActive: true, isBlocked: { $ne: true } }).toArray();
  const candByAlias = {};
  candidates.forEach(c => { candByAlias[c.globalAlias] = c; });

  // Map: which candidates apply to which new jobs (realistic skill matches)
  const applicationMap = [
    // Job 0: Senior Kubernetes Engineer
    { jobIdx: 0, candidates: [
      { alias: 'vikram-reddy', matched: ['kubernetes', 'docker', 'terraform', 'aws', 'linux', 'python', 'ci/cd', 'git'], missing: ['helm'], score: 92 },
      { alias: 'siddharth-das', matched: ['aws', 'docker', 'kubernetes', 'terraform', 'python', 'linux', 'ci/cd'], missing: ['helm', 'git'], score: 82 },
      { alias: 'amit-choudhury', matched: ['linux', 'docker', 'kubernetes', 'aws', 'terraform', 'python', 'ci/cd', 'git'], missing: ['helm'], score: 88 },
      { alias: 'sanjay-nambiar', matched: ['kubernetes', 'docker', 'terraform', 'aws', 'python', 'ci/cd', 'git', 'linux', 'helm'], missing: [], score: 97 },
      { alias: 'neha-kapoor', matched: ['docker', 'kubernetes', 'aws', 'linux', 'git'], missing: ['terraform', 'python', 'ci/cd', 'helm'], score: 58 },
    ]},
    // Job 1: AWS Solutions Architect
    { jobIdx: 1, candidates: [
      { alias: 'siddharth-das', matched: ['aws', 'terraform', 'docker', 'kubernetes', 'python', 'linux', 'ci/cd', 'system design', 'cloudformation'], missing: ['git'], score: 94 },
      { alias: 'vikram-reddy', matched: ['aws', 'docker', 'kubernetes', 'terraform', 'python', 'linux', 'ci/cd', 'git'], missing: ['system design', 'cloudformation'], score: 82 },
      { alias: 'amit-choudhury', matched: ['linux', 'docker', 'kubernetes', 'aws', 'terraform', 'python', 'ci/cd', 'git'], missing: ['system design', 'cloudformation'], score: 80 },
      { alias: 'sanjay-nambiar', matched: ['kubernetes', 'docker', 'terraform', 'aws', 'python', 'ci/cd', 'git', 'linux', 'helm'], missing: ['system design', 'cloudformation'], score: 78 },
    ]},
    // Job 2: Site Reliability Engineer
    { jobIdx: 2, candidates: [
      { alias: 'amit-choudhury', matched: ['linux', 'docker', 'kubernetes', 'aws', 'prometheus', 'python', 'git', 'ci/cd', 'terraform'], missing: [], score: 96 },
      { alias: 'vikram-reddy', matched: ['docker', 'kubernetes', 'aws', 'prometheus', 'linux', 'python', 'git', 'ci/cd', 'terraform'], missing: [], score: 95 },
      { alias: 'siddharth-das', matched: ['aws', 'docker', 'kubernetes', 'terraform', 'python', 'linux', 'ci/cd'], missing: ['prometheus', 'git'], score: 80 },
      { alias: 'sanjay-nambiar', matched: ['kubernetes', 'docker', 'terraform', 'aws', 'python', 'ci/cd', 'git', 'linux'], missing: ['prometheus'], score: 86 },
      { alias: 'tarun-ahuja', matched: ['python', 'docker', 'kubernetes', 'aws', 'ci/cd', 'git', 'linux'], missing: ['prometheus', 'terraform'], score: 74 },
    ]},
    // Job 3: Python DevOps Automation Engineer
    { jobIdx: 3, candidates: [
      { alias: 'rohan-gupta', matched: ['python', 'docker', 'aws', 'git', 'linux'], missing: ['terraform', 'jenkins', 'ci/cd', 'ansible'], score: 62 },
      { alias: 'amit-choudhury', matched: ['linux', 'docker', 'aws', 'terraform', 'python', 'ci/cd', 'git', 'nginx'], missing: ['jenkins', 'ansible'], score: 84 },
      { alias: 'sanjay-nambiar', matched: ['kubernetes', 'docker', 'terraform', 'aws', 'python', 'ci/cd', 'jenkins', 'git', 'linux', 'helm', 'argocd'], missing: ['ansible'], score: 90 },
      { alias: 'rahul-kumar', matched: ['python', 'docker', 'git', 'linux'], missing: ['aws', 'terraform', 'jenkins', 'ci/cd', 'ansible'], score: 52 },
      { alias: 'lakshmi-rajan', matched: ['python', 'linux', 'docker', 'aws', 'git', 'ci/cd'], missing: ['terraform', 'jenkins', 'ansible'], score: 70 },
      { alias: 'tarun-ahuja', matched: ['python', 'docker', 'aws', 'ci/cd', 'git', 'linux'], missing: ['terraform', 'jenkins', 'ansible'], score: 68 },
      { alias: 'ashwin-naik', matched: ['python', 'docker', 'aws', 'git', 'linux'], missing: ['terraform', 'jenkins', 'ci/cd', 'ansible'], score: 60 },
    ]},
    // Job 4: Cloud Security Engineer
    { jobIdx: 4, candidates: [
      { alias: 'lakshmi-rajan', matched: ['aws', 'docker', 'linux', 'python', 'ci/cd', 'git'], missing: ['terraform', 'kubernetes'], score: 78 },
      { alias: 'vikram-reddy', matched: ['aws', 'docker', 'linux', 'python', 'terraform', 'ci/cd', 'git', 'kubernetes'], missing: [], score: 95 },
      { alias: 'siddharth-das', matched: ['aws', 'docker', 'linux', 'python', 'terraform', 'ci/cd', 'kubernetes'], missing: ['git'], score: 88 },
      { alias: 'sanjay-nambiar', matched: ['kubernetes', 'docker', 'terraform', 'aws', 'python', 'ci/cd', 'git', 'linux'], missing: [], score: 93 },
      { alias: 'amit-choudhury', matched: ['linux', 'docker', 'kubernetes', 'aws', 'terraform', 'python', 'ci/cd', 'git'], missing: [], score: 94 },
      { alias: 'tarun-ahuja', matched: ['python', 'docker', 'kubernetes', 'aws', 'ci/cd', 'git', 'linux'], missing: ['terraform'], score: 82 },
    ]},
  ];

  const appDocs = [];
  const seen = new Set();

  for (const mapping of applicationMap) {
    const jobId = insertedJobIds[mapping.jobIdx];
    for (const c of mapping.candidates) {
      const cand = candByAlias[c.alias];
      if (!cand) { console.log('WARN: candidate not found: ' + c.alias); continue; }
      const key = jobId.toString() + '|' + cand._id.toString();
      if (seen.has(key)) continue;
      seen.add(key);
      appDocs.push({
        jobId,
        candidateId: cand._id.toString(),
        resumeScore: c.score,
        matchedSkills: c.matched,
        missingSkills: c.missing,
        status: 'submitted',
        createdAt: new Date(Date.now() - Math.floor(Math.random() * 10) * 86400000),
        updatedAt: new Date()
      });
    }
  }

  if (appDocs.length > 0) {
    const appResult = await db.collection('applications').insertMany(appDocs);
    console.log('Inserted ' + appResult.insertedCount + ' new applications');
  }

  // Final count for Vikram
  const allVikramJobs = await db.collection('jobs').find({ postedByRecruiterId: recruiterId, status: 'active' }).toArray();
  let totalApps = 0;
  let submittedApps = 0;
  for (const j of allVikramJobs) {
    const jApps = await db.collection('applications').find({ jobId: j._id }).toArray();
    totalApps += jApps.length;
    submittedApps += jApps.filter(a => a.status === 'submitted').length;
  }
  console.log('\n=== Vikram Reddy @ CloudNine ===');
  console.log('Total jobs: ' + allVikramJobs.length);
  console.log('Total applications: ' + totalApps);
  console.log('Submitted (pending ATS): ' + submittedApps);
  allVikramJobs.forEach(j => console.log('  - ' + j.title));

  await mongoose.disconnect();
}

run().catch(e => { console.error(e); process.exit(1); });
