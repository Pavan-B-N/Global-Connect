const mongoose = require('./auth-service/node_modules/mongoose');

async function run() {
  await mongoose.connect('mongodb://0.0.0.0:27017/global_connect');
  const db = mongoose.connection.db;

  const candidates = await db.collection('candidates').find({}).toArray();
  const employees = await db.collection('employees').find({}).toArray();
  const companies = await db.collection('companies').find({}).toArray();

  const candByAlias = {};
  candidates.forEach(c => { candByAlias[c.globalAlias] = c; });

  const compById = {};
  companies.forEach(c => { compById[c._id.toString()] = c; });

  const empByCompany = {};
  employees.forEach(e => {
    if (!empByCompany[e.companyId]) empByCompany[e.companyId] = [];
    empByCompany[e.companyId].push(e);
  });

  // Candidates who have connects (those who are also recruiters at companies)
  // Each recruiter-candidate gets connects from their company's other recruiters or managers
  const connectData = [
    // Aarav Patel @ Technovate - 2 reviewed, 2 submitted
    { alias: 'aarav-patel', company: 'technovate', connects: [
      { status: 'reviewed', rating: 4, from: 'tanvi-desai', comment: 'Aarav has been exceptional at sourcing frontend talent. His technical screening process is thorough and efficient.', managerComment: 'Agreed. Aarav consistently brings in high-quality candidates.', period: 'Q1 2026', reflectPast: [{ title: 'Hired 12 frontend engineers', body: 'Successfully filled all open React positions within 3 weeks average.' }, { title: 'Improved screening process', body: 'Introduced live coding assessments that reduced false positives by 40%.' }], planFuture: [{ title: 'Scale hiring pipeline', body: 'Target 20 hires next quarter with same quality bar.' }] },
      { status: 'reviewed', rating: 5, from: 'tanvi-desai', comment: 'Outstanding quarter. Aarav built the entire frontend hiring pipeline from scratch.', managerComment: 'Best recruiter on the team. Promoting to lead.', period: 'Q4 2025', reflectPast: [{ title: 'Built frontend hiring pipeline', body: 'Created end-to-end process from sourcing to offer.' }], planFuture: [{ title: 'Mentor junior recruiters', body: 'Train 2 new team members on technical screening.' }] },
      { status: 'submitted', rating: 0, from: 'aarav-patel', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Closed 8 senior roles', body: 'All senior React positions filled with strong candidates.' }, { title: 'Reduced time-to-hire', body: 'Average time-to-hire dropped from 28 to 18 days.' }], reflectSetbacks: 'Lost 2 candidates to competing offers from FAANG companies.', planFuture: [{ title: 'Improve offer competitiveness', body: 'Work with compensation team on better packages.' }], planActions: 'Schedule meeting with HR head about salary bands.' },
      { status: 'submitted', rating: 0, from: 'aarav-patel', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Launched referral program', body: 'New employee referral program generated 15 qualified leads.' }], planFuture: [{ title: 'Expand to backend hiring', body: 'Cross-train to support Node.js backend positions.' }] }
    ]},
    // Priya Sharma @ FinPulse - 2 reviewed, 2 submitted
    { alias: 'priya-sharma', company: 'finpulse', connects: [
      { status: 'reviewed', rating: 4, from: 'priya-sharma', comment: 'Strong Q1 performance across product hiring.', managerComment: 'Priya has shown great judgment in evaluating full-stack candidates. Keep it up.', period: 'Q1 2026', reflectPast: [{ title: 'Filled 6 full-stack positions', body: 'All hires passed probation with positive feedback from managers.' }], planFuture: [{ title: 'Diversify sourcing channels', body: 'Explore LinkedIn alternatives for niche fintech talent.' }] },
      { status: 'reviewed', rating: 3, from: 'priya-sharma', comment: 'Decent quarter but struggled with senior roles.', managerComment: 'Need to improve engagement with senior candidates. Consider executive search training.', period: 'Q4 2025', reflectPast: [{ title: 'Hired 4 junior developers', body: 'Solid pipeline for entry-level positions.' }], reflectSetbacks: 'Could not close 2 senior backend positions.', planFuture: [{ title: 'Attend headhunting workshop', body: 'Enroll in advanced sourcing techniques course.' }] },
      { status: 'submitted', rating: 0, from: 'priya-sharma', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Built fintech talent pool', body: 'Created database of 200+ pre-screened fintech candidates.' }], planFuture: [{ title: 'Launch campus program', body: 'Partner with 5 top engineering colleges for intern pipeline.' }] },
      { status: 'submitted', rating: 0, from: 'priya-sharma', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Improved candidate experience', body: 'NPS score from candidates improved from 7.2 to 8.8.' }], planFuture: [{ title: 'Automate scheduling', body: 'Implement calendar integration for interview scheduling.' }] }
    ]},
    // Vikram Reddy @ CloudNine - 3 reviewed, 2 submitted
    { alias: 'vikram-reddy', company: 'cloudnine', connects: [
      { status: 'reviewed', rating: 5, from: 'vikram-reddy', comment: 'Exceptional performance in DevOps hiring.', managerComment: 'Vikram is our top performer. His deep technical knowledge makes him invaluable for infrastructure hiring.', period: 'Q1 2026', reflectPast: [{ title: 'Hired 10 DevOps engineers', body: 'Filled all cloud infrastructure roles with Kubernetes-experienced candidates.' }, { title: 'Created technical assessment', body: 'Designed hands-on Terraform assessment used company-wide.' }], planFuture: [{ title: 'Build SRE hiring track', body: 'Create dedicated pipeline for SRE positions.' }] },
      { status: 'reviewed', rating: 4, from: 'vikram-reddy', comment: 'Strong quarter with good pipeline metrics.', managerComment: 'Solid work. Focus on reducing offer rejection rate.', period: 'Q4 2025', reflectPast: [{ title: 'Sourced 50+ DevOps candidates', body: 'Built strong pipeline from conference networking.' }], planFuture: [{ title: 'Improve offer acceptance', body: 'Work on employer branding content.' }] },
      { status: 'reviewed', rating: 4, from: 'vikram-reddy', comment: 'Good progress on cloud team expansion.', managerComment: 'Keep the momentum going.', period: 'Q3 2025', reflectPast: [{ title: 'Expanded to multi-cloud hiring', body: 'Added Azure and GCP skill screening.' }], planFuture: [{ title: 'Cross-train on security hiring', body: 'Learn cloud security assessment criteria.' }] },
      { status: 'submitted', rating: 0, from: 'vikram-reddy', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Launched DevOps bootcamp partnership', body: 'Partnered with 3 bootcamps for junior DevOps pipeline.' }], planFuture: [{ title: 'International hiring', body: 'Explore remote DevOps talent from Eastern Europe.' }] },
      { status: 'submitted', rating: 0, from: 'vikram-reddy', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Reduced cost-per-hire', body: 'Brought cost-per-hire down 25% through direct sourcing.' }], planFuture: [{ title: 'Build employer brand', body: 'Create technical blog series featuring engineering team.' }] }
    ]},
    // Divya Menon @ HealthStack - 2 reviewed, 2 submitted
    { alias: 'divya-menon', company: 'healthstack', connects: [
      { status: 'reviewed', rating: 4, from: 'divya-menon', comment: 'Successfully staffed the new microservices team.', managerComment: 'Divya understands our technical requirements deeply. Great cultural fit assessment too.', period: 'Q1 2026', reflectPast: [{ title: 'Built backend team from scratch', body: 'Hired 8 Java/Spring Boot developers for new health records platform.' }], planFuture: [{ title: 'Scale mobile team', body: 'Hire 5 React Native developers for patient app.' }] },
      { status: 'reviewed', rating: 3, from: 'divya-menon', comment: 'Mixed results this quarter.', managerComment: 'Good effort on senior roles. Need faster turnaround on mid-level positions.', period: 'Q4 2025', reflectPast: [{ title: 'Filled 3 senior positions', body: 'Brought in experienced architects.' }], reflectSetbacks: 'Mid-level pipeline was slow due to competitive market.', planFuture: [{ title: 'Streamline process', body: 'Reduce interview rounds from 5 to 3.' }] },
      { status: 'submitted', rating: 0, from: 'divya-menon', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Healthcare compliance training', body: 'Completed HIPAA awareness certification to better assess compliance-aware candidates.' }], planFuture: [{ title: 'Build healthtech talent community', body: 'Launch quarterly healthtech meetup.' }] },
      { status: 'submitted', rating: 0, from: 'divya-menon', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Improved diversity metrics', body: 'Increased female candidate pipeline by 35%.' }], planFuture: [{ title: 'Partner with women-in-tech orgs', body: 'Sponsor 2 diversity-focused tech events.' }] }
    ]},
    // Meera Iyer @ DataForge - 2 reviewed, 2 submitted
    { alias: 'meera-iyer', company: 'dataforge', connects: [
      { status: 'reviewed', rating: 5, from: 'meera-iyer', comment: 'Outstanding data team hiring.', managerComment: 'Meera has built the best data science hiring process I have seen. Her technical depth is unmatched.', period: 'Q1 2026', reflectPast: [{ title: 'Hired 7 data scientists', body: 'All with ML publication track records.' }, { title: 'Created ML assessment platform', body: 'Built take-home ML challenge used for all data roles.' }], planFuture: [{ title: 'Launch data engineering track', body: 'Separate pipeline for data engineers vs data scientists.' }] },
      { status: 'reviewed', rating: 4, from: 'meera-iyer', comment: 'Solid quarter for analytics hiring.', managerComment: 'Good work. Let us focus on reducing time-to-offer.', period: 'Q4 2025', reflectPast: [{ title: 'Filled analytics team', body: 'Hired 5 analysts with strong SQL and visualization skills.' }], planFuture: [{ title: 'Build ML ops pipeline', body: 'Start hiring for MLOps roles.' }] },
      { status: 'submitted', rating: 0, from: 'meera-iyer', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Conference sourcing', body: 'Sourced 20 candidates from PyCon and ML conference.' }], planFuture: [{ title: 'PhD recruitment program', body: 'Partner with IISc and IIT research labs.' }] },
      { status: 'submitted', rating: 0, from: 'meera-iyer', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Improved technical screening', body: 'Added live Jupyter notebook assessment reducing false positives.' }], planFuture: [{ title: 'GenAI hiring', body: 'Build assessment for LLM and generative AI roles.' }] }
    ]},
    // Neha Kapoor @ PayVault - 2 reviewed, 2 submitted
    { alias: 'neha-kapoor', company: 'payvault', connects: [
      { status: 'reviewed', rating: 4, from: 'neha-kapoor', comment: 'Strong Go and systems hiring.', managerComment: 'Neha excels at finding niche Go developers. Her network in the Go community is valuable.', period: 'Q1 2026', reflectPast: [{ title: 'Hired 6 Go developers', body: 'All with distributed systems experience.' }], planFuture: [{ title: 'Expand fintech network', body: 'Attend more payment industry conferences.' }] },
      { status: 'reviewed', rating: 4, from: 'neha-kapoor', comment: 'Good progress on microservices team.', managerComment: 'Keep building the senior pipeline.', period: 'Q4 2025', reflectPast: [{ title: 'Built payment team', body: 'Assembled core payment processing team.' }], planFuture: [{ title: 'Security hiring', body: 'Add payment security specialists to pipeline.' }] },
      { status: 'submitted', rating: 0, from: 'neha-kapoor', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Go community engagement', body: 'Organized Go meetup with 100+ attendees.' }], planFuture: [{ title: 'Open source contributions', body: 'Encourage company open source to attract talent.' }] },
      { status: 'submitted', rating: 0, from: 'neha-kapoor', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Compliance hiring', body: 'Hired 2 compliance engineers for PCI-DSS requirements.' }], planFuture: [{ title: 'Fraud team', body: 'Build fraud detection engineering team.' }] }
    ]},
    // Siddharth Das @ CloudSync - 2 reviewed, 2 submitted
    { alias: 'siddharth-das', company: 'cloudsync', connects: [
      { status: 'reviewed', rating: 5, from: 'siddharth-das', comment: 'Exceptional SRE hiring this quarter.', managerComment: 'Siddharth has single-handedly built our SRE practice through strategic hiring.', period: 'Q1 2026', reflectPast: [{ title: 'Built SRE team', body: 'Hired 5 SRE engineers with on-call experience.' }], planFuture: [{ title: 'Platform engineering', body: 'Hire platform engineers for internal developer tools.' }] },
      { status: 'reviewed', rating: 4, from: 'siddharth-das', comment: 'Solid infrastructure hiring.', managerComment: 'Good technical depth in assessments.', period: 'Q4 2025', reflectPast: [{ title: 'Cloud migration team', body: 'Staffed migration team for AWS to multi-cloud move.' }], planFuture: [{ title: 'FinOps hiring', body: 'New FinOps role for cloud cost optimization.' }] },
      { status: 'submitted', rating: 0, from: 'siddharth-das', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Chaos engineering focus', body: 'Sourced candidates with chaos engineering experience.' }], planFuture: [{ title: 'Expand remote hiring', body: 'Open positions to tier-2 city candidates.' }] },
      { status: 'submitted', rating: 0, from: 'siddharth-das', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Observability team', body: 'Hired 3 engineers for Prometheus/Grafana stack.' }], planFuture: [{ title: 'Security SRE', body: 'Cross-functional security-SRE role.' }] }
    ]},
    // Ishita Agarwal @ NexGen AI - 2 reviewed, 2 submitted
    { alias: 'ishita-agarwal', company: 'nexgen-ai', connects: [
      { status: 'reviewed', rating: 5, from: 'nisha-malhotra', comment: 'Ishita has transformed our AI research hiring process.', managerComment: 'Her domain expertise in NLP makes her uniquely qualified. Continue the great work.', period: 'Q1 2026', reflectPast: [{ title: 'Hired 4 NLP researchers', body: 'All with published papers in top-tier conferences.' }], planFuture: [{ title: 'LLM team', body: 'Build dedicated LLM fine-tuning team.' }] },
      { status: 'reviewed', rating: 4, from: 'nisha-malhotra', comment: 'Good research team expansion.', managerComment: 'Strong technical screening but need faster turnaround.', period: 'Q4 2025', reflectPast: [{ title: 'Research partnerships', body: 'Established hiring pipeline from IISc AI lab.' }], planFuture: [{ title: 'International researchers', body: 'Tap into global AI research community.' }] },
      { status: 'submitted', rating: 0, from: 'ishita-agarwal', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'AI conference sourcing', body: 'Sourced 15 candidates from NeurIPS and EMNLP.' }], planFuture: [{ title: 'AI safety hiring', body: 'New track for responsible AI engineers.' }] },
      { status: 'submitted', rating: 0, from: 'ishita-agarwal', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Improved ML assessment', body: 'Created paper review assessment for research candidates.' }], planFuture: [{ title: 'Multimodal team', body: 'Hire for vision-language model research.' }] }
    ]},
    // Suresh Venkat @ Zenith - 2 reviewed, 2 submitted
    { alias: 'suresh-venkat', company: 'zenith-soft', connects: [
      { status: 'reviewed', rating: 5, from: 'suresh-venkat', comment: 'Led architecture team hiring with precision.', managerComment: 'Suresh brings unmatched technical judgment to senior hiring. Promotion well deserved.', period: 'Q1 2026', reflectPast: [{ title: 'Hired 3 senior architects', body: 'Each with 10+ years and system design expertise.' }], planFuture: [{ title: 'CTO office hiring', body: 'Support C-level technical leadership search.' }] },
      { status: 'reviewed', rating: 4, from: 'suresh-venkat', comment: 'Built strong Java team.', managerComment: 'Excellent senior pipeline. Keep nurturing relationships.', period: 'Q4 2025', reflectPast: [{ title: 'Enterprise Java team', body: 'Hired 8 Spring Boot developers for enterprise projects.' }], planFuture: [{ title: 'Microservices migration team', body: 'Hire migration specialists.' }] },
      { status: 'submitted', rating: 0, from: 'suresh-venkat', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Architecture review board', body: 'Participated in technical review board for candidate assessments.' }], planFuture: [{ title: 'Staff+ hiring', body: 'Create dedicated staff engineer hiring track.' }] },
      { status: 'submitted', rating: 0, from: 'suresh-venkat', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Open source contributions screening', body: 'Added GitHub profile analysis to assessment process.' }], planFuture: [{ title: 'Tech lead pipeline', body: 'Build bench strength for tech lead positions.' }] }
    ]},
    // Komal Oberoi @ DevHub - 2 reviewed, 2 submitted
    { alias: 'komal-oberoi', company: 'devhub', connects: [
      { status: 'reviewed', rating: 4, from: 'komal-oberoi', comment: 'Strong platform engineering hiring.', managerComment: 'Komal has great instinct for developer tools talent. Well done.', period: 'Q1 2026', reflectPast: [{ title: 'Hired 5 platform engineers', body: 'All experienced with CI/CD and developer experience.' }], planFuture: [{ title: 'Developer advocacy', body: 'Hire developer advocates for community building.' }] },
      { status: 'reviewed', rating: 4, from: 'komal-oberoi', comment: 'Good quarter for frontend hiring.', managerComment: 'Solid pipeline. Improve senior conversion rate.', period: 'Q4 2025', reflectPast: [{ title: 'React team expansion', body: 'Added 4 React developers to platform UI team.' }], planFuture: [{ title: 'Design system team', body: 'Hire for design systems and component library.' }] },
      { status: 'submitted', rating: 0, from: 'komal-oberoi', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Open source community', body: 'Sourced developers from popular open source projects.' }], planFuture: [{ title: 'Hackathon hiring', body: 'Organize company hackathon as recruiting event.' }] },
      { status: 'submitted', rating: 0, from: 'komal-oberoi', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Improved onboarding feedback', body: 'New hires report 4.5/5 onboarding satisfaction.' }], planFuture: [{ title: 'API team growth', body: 'Expand API platform team with GraphQL experts.' }] }
    ]},
    // Deepak Hegde @ TravelSync - 2 reviewed, 2 submitted
    { alias: 'deepak-hegde', company: 'travelsync', connects: [
      { status: 'reviewed', rating: 4, from: 'deepak-hegde', comment: 'Successful backend team build.', managerComment: 'Deepak brings strong Node.js community connections. Good hires this quarter.', period: 'Q1 2026', reflectPast: [{ title: 'Hired 4 Node.js developers', body: 'All with high-traffic system experience relevant to travel platform.' }], planFuture: [{ title: 'Real-time team', body: 'Hire WebSocket and real-time data specialists.' }] },
      { status: 'reviewed', rating: 3, from: 'deepak-hegde', comment: 'Challenging quarter.', managerComment: 'Market was tough for backend talent. Good effort maintaining pipeline.', period: 'Q4 2025', reflectPast: [{ title: 'Pipeline maintenance', body: 'Kept 30+ active candidates despite slow market.' }], reflectSetbacks: 'Lost 3 offers to competitors with higher compensation.', planFuture: [{ title: 'Compensation benchmarking', body: 'Present market data to leadership for salary revision.' }] },
      { status: 'submitted', rating: 0, from: 'deepak-hegde', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Travel tech meetup', body: 'Organized travel-tech meetup attracting 80 developers.' }], planFuture: [{ title: 'Remote-first hiring', body: 'Open all backend roles to fully remote candidates.' }] },
      { status: 'submitted', rating: 0, from: 'deepak-hegde', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Microservices assessment', body: 'Created system design interview focused on booking systems.' }], planFuture: [{ title: 'Search team', body: 'Build dedicated search and recommendation team.' }] }
    ]},
    // Lakshmi Rajan @ CyberFort - 2 reviewed, 2 submitted
    { alias: 'lakshmi-rajan', company: 'cyberfort', connects: [
      { status: 'reviewed', rating: 5, from: 'lakshmi-rajan', comment: 'Excellent security team expansion.', managerComment: 'Lakshmi understands the security talent market better than anyone. Exceptional work.', period: 'Q1 2026', reflectPast: [{ title: 'Hired 6 security engineers', body: 'Pen testers, AppSec engineers, and SOC analysts.' }], planFuture: [{ title: 'Red team', body: 'Build dedicated red team for offensive security.' }] },
      { status: 'reviewed', rating: 4, from: 'lakshmi-rajan', comment: 'Built AppSec practice hiring.', managerComment: 'Strong niche sourcing. Good community engagement.', period: 'Q4 2025', reflectPast: [{ title: 'Bug bounty talent', body: 'Recruited 3 engineers from bug bounty community.' }], planFuture: [{ title: 'Cloud security', body: 'Hire cloud security architects.' }] },
      { status: 'submitted', rating: 0, from: 'lakshmi-rajan', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'OWASP community', body: 'Active in OWASP chapter, sourced 10 candidates.' }], planFuture: [{ title: 'CTF recruiting', body: 'Use CTF competitions as talent sourcing events.' }] },
      { status: 'submitted', rating: 0, from: 'lakshmi-rajan', comment: '', period: 'Q2 2026', initiatedBy: 'candidate', reflectPast: [{ title: 'Security certifications', body: 'Added OSCP/CEH requirement screening to pipeline.' }], planFuture: [{ title: 'Threat intelligence', body: 'New threat intelligence analyst positions.' }] }
    ]}
  ];

  const feedbackDocs = [];

  for (const cd of connectData) {
    const cand = candByAlias[cd.alias];
    if (!cand) { console.log('WARN: candidate not found: ' + cd.alias); continue; }

    const comp = companies.find(c => c.companyAlias === cd.company);
    if (!comp) { console.log('WARN: company not found: ' + cd.company); continue; }

    const emp = employees.find(e => e.candidateAlias === cd.alias && e.companyId === comp._id.toString());
    if (!emp) { console.log('WARN: employee not found: ' + cd.alias + ' at ' + cd.company); continue; }

    for (const conn of cd.connects) {
      let fromEmp = emp;
      if (conn.from !== cd.alias) {
        fromEmp = employees.find(e => e.candidateAlias === conn.from && e.companyId === comp._id.toString());
        if (!fromEmp) fromEmp = emp; // fallback
      }

      feedbackDocs.push({
        companyId: comp._id.toString(),
        fromEmployeeId: fromEmp._id.toString(),
        fromName: fromEmp.name,
        toEmployeeId: emp._id.toString(),
        toName: emp.name,
        rating: conn.rating,
        comment: conn.comment || '',
        period: conn.period || '',
        type: 'performance',
        status: conn.status,
        initiatedBy: conn.initiatedBy || 'manager',
        candidateAlias: cd.alias,
        managerComment: conn.managerComment || '',
        reflectPast: conn.reflectPast || [],
        reflectSetbacks: conn.reflectSetbacks || '',
        planFuture: conn.planFuture || [],
        planActions: conn.planActions || '',
        reflectionPeriod: conn.period || '',
        createdAt: new Date(Date.now() - Math.floor(Math.random() * 90) * 86400000),
        updatedAt: new Date()
      });
    }
  }

  // Clear old seed connects
  const seedAliases = connectData.map(cd => cd.alias);
  await db.collection('feedbacks').deleteMany({ candidateAlias: { $in: seedAliases } });

  if (feedbackDocs.length > 0) {
    const result = await db.collection('feedbacks').insertMany(feedbackDocs);
    console.log('Inserted ' + result.insertedCount + ' connect/feedback records');
  }

  // Summary
  const reviewed = feedbackDocs.filter(f => f.status === 'reviewed').length;
  const submitted = feedbackDocs.filter(f => f.status === 'submitted').length;
  console.log('Reviewed: ' + reviewed + ', Submitted (in review): ' + submitted);
  console.log('Done!');

  await mongoose.disconnect();
}

run().catch(e => { console.error(e); process.exit(1); });
