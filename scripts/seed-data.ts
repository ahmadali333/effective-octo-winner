/**
 * Seed script — clears ALL tables except admins, then seeds realistic demo data.
 * Run with: npx tsx scripts/seed-data.ts
 */

import { PrismaClient } from '@prisma/client';
import { loadRepoEnv } from '../packages/config/src/load-env.js';
import { createHash } from 'node:crypto';

loadRepoEnv();

const prisma = new PrismaClient();

function codeHash(code: string) {
  return createHash('sha256').update(code).digest('hex');
}

async function clearAllExceptAdmins() {
  console.log('[seed] Clearing all tables except admins...');

  // Delete in order respecting foreign keys (children first)
  await prisma.ledgerExport.deleteMany();
  await prisma.receiptExtraction.deleteMany();
  await prisma.emailMessage.deleteMany();
  await prisma.emailThread.deleteMany();
  await prisma.skillVettingResult.deleteMany();
  // Unlink currentVersion before deleting skill versions
  await prisma.skill.updateMany({ data: { currentVersionId: null } });
  await prisma.skillVersion.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.usageLog.deleteMany();
  await prisma.message.deleteMany();
  await prisma.participant.deleteMany();
  await prisma.memoryRecord.deleteMany();
  await prisma.telegramChat.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.ghlActionLog.deleteMany();
  await prisma.subAgentTask.deleteMany();
  await prisma.job.deleteMany();
  await prisma.integration.deleteMany();
  await prisma.systemSetting.deleteMany();
  await prisma.followUpRecommendation.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.adminSession.deleteMany();
  // NOTE: admins table is NOT cleared

  console.log('[seed] All tables cleared (admins preserved).');
}

async function seedData() {
  const admin = await prisma.admin.findFirst({ where: { role: 'super_admin' } });
  const adminId = admin?.id ?? null;

  // ── Conversations + Participants + Messages ──────────────

  const now = new Date();
  const ago = (hours: number) => new Date(now.getTime() - hours * 3600_000);

  const conv1 = await prisma.conversation.create({
    data: {
      channel: 'telegram',
      externalId: 'tg_chat_100201',
      title: 'Ahmed — Office Lease Inquiry',
      status: 'active',
      createdAt: ago(72),
    },
  });

  const conv2 = await prisma.conversation.create({
    data: {
      channel: 'telegram',
      externalId: 'tg_chat_100202',
      title: 'Sara — Employment Contract Review',
      status: 'active',
      createdAt: ago(48),
    },
  });

  const conv3 = await prisma.conversation.create({
    data: {
      channel: 'email',
      externalId: 'email_thread_5001',
      title: 'Ali — Trademark Registration',
      status: 'archived',
      createdAt: ago(168),
    },
  });

  const conv4 = await prisma.conversation.create({
    data: {
      channel: 'telegram',
      externalId: 'tg_chat_100203',
      title: 'Fatima — Debt Collection Advice',
      status: 'active',
      createdAt: ago(24),
    },
  });

  const conv5 = await prisma.conversation.create({
    data: {
      channel: 'admin_portal',
      externalId: 'portal_001',
      title: 'Internal — Weekly Case Review',
      status: 'closed',
      createdAt: ago(120),
    },
  });

  // Telegram chats
  await prisma.telegramChat.createMany({
    data: [
      {
        conversationId: conv1.id,
        telegramChatId: '100201',
        telegramUserId: '900001',
        username: 'ahmed_biz',
        firstName: 'Ahmed',
        lastName: 'Al-Farsi',
        chatType: 'private',
      },
      {
        conversationId: conv2.id,
        telegramChatId: '100202',
        telegramUserId: '900002',
        username: 'sara_legal',
        firstName: 'Sara',
        lastName: 'Khan',
        chatType: 'private',
      },
      {
        conversationId: conv4.id,
        telegramChatId: '100203',
        telegramUserId: '900004',
        username: 'fatima_m',
        firstName: 'Fatima',
        lastName: 'Mahmoud',
        chatType: 'private',
      },
    ],
  });

  // Email thread
  await prisma.emailThread.create({
    data: {
      conversationId: conv3.id,
      subject: 'RE: Trademark Registration — Al-Noor Sweets',
      threadId: 'thread_abc123',
      fromAddress: 'ali@alnoorsweets.com',
      toAddresses: ['legal@nexclaw.com'],
      lastMessageAt: ago(150),
    },
  });

  // Participants
  const partAhmed = await prisma.participant.create({
    data: { conversationId: conv1.id, externalId: '900001', channel: 'telegram', displayName: 'Ahmed Al-Farsi' },
  });
  const partBot1 = await prisma.participant.create({
    data: { conversationId: conv1.id, externalId: 'bot', channel: 'telegram', displayName: 'NexClaw Bot' },
  });

  const partSara = await prisma.participant.create({
    data: { conversationId: conv2.id, externalId: '900002', channel: 'telegram', displayName: 'Sara Khan' },
  });
  const partBot2 = await prisma.participant.create({
    data: { conversationId: conv2.id, externalId: 'bot', channel: 'telegram', displayName: 'NexClaw Bot' },
  });

  const partAli = await prisma.participant.create({
    data: { conversationId: conv3.id, externalId: 'ali@alnoorsweets.com', channel: 'email', displayName: 'Ali Noor' },
  });
  const partBot3 = await prisma.participant.create({
    data: { conversationId: conv3.id, externalId: 'bot', channel: 'email', displayName: 'NexClaw Bot' },
  });

  const partFatima = await prisma.participant.create({
    data: { conversationId: conv4.id, externalId: '900004', channel: 'telegram', displayName: 'Fatima Mahmoud' },
  });
  const partBot4 = await prisma.participant.create({
    data: { conversationId: conv4.id, externalId: 'bot', channel: 'telegram', displayName: 'NexClaw Bot' },
  });

  // Messages — conv1 (Ahmed lease inquiry)
  const msgs1 = [
    { participantId: partAhmed.id, direction: 'inbound' as const, content: 'Hi, I need help reviewing a commercial lease agreement for my new office in Business Bay.', createdAt: ago(71) },
    { participantId: partBot1.id, direction: 'outbound' as const, content: 'Hello Ahmed! I can help with that. Could you share the lease agreement document? I will review the key terms, rent escalation clauses, and any hidden liabilities.', createdAt: ago(71), tokenUsage: 320 },
    { participantId: partAhmed.id, direction: 'inbound' as const, content: 'Sure, here is the PDF. The landlord is asking for a 3-year lock-in. Is that standard?', createdAt: ago(70) },
    { participantId: partBot1.id, direction: 'outbound' as const, content: 'A 3-year lock-in is common for commercial leases in Dubai. However, I recommend negotiating an early termination clause with a 3-month notice period and a penalty cap of 2 months rent. I also noticed the maintenance clause assigns all HVAC costs to you — we should push back on that.', createdAt: ago(70), tokenUsage: 580 },
    { participantId: partAhmed.id, direction: 'inbound' as const, content: 'Great advice. Can you draft a counter-proposal email?', createdAt: ago(48) },
    { participantId: partBot1.id, direction: 'outbound' as const, content: 'Done! I have drafted a counter-proposal email requesting an early termination clause and shared HVAC maintenance. I have sent it to your email for review before forwarding to the landlord.', createdAt: ago(48), tokenUsage: 420 },
  ];

  for (const m of msgs1) {
    await prisma.message.create({
      data: { conversationId: conv1.id, ...m, status: 'delivered' },
    });
  }

  // Messages — conv2 (Sara employment contract)
  const msgs2 = [
    { participantId: partSara.id, direction: 'inbound' as const, content: 'I received an employment offer but the non-compete clause seems very broad. Can you review it?', createdAt: ago(47) },
    { participantId: partBot2.id, direction: 'outbound' as const, content: 'Of course, Sara. Please share the relevant sections. Non-compete clauses in UAE labor law must be reasonable in scope, geography, and duration to be enforceable.', createdAt: ago(47), tokenUsage: 290 },
    { participantId: partSara.id, direction: 'inbound' as const, content: 'It says 2 years, all of GCC, and covers "any technology company". That feels too wide.', createdAt: ago(46) },
    { participantId: partBot2.id, direction: 'outbound' as const, content: 'You are correct — that is overly broad and likely unenforceable under UAE Federal Decree-Law No. 33 of 2021, Article 10. I recommend negotiating it down to 6 months, UAE only, and limited to direct competitors in your specific sub-sector.', createdAt: ago(46), tokenUsage: 510 },
  ];

  for (const m of msgs2) {
    await prisma.message.create({
      data: { conversationId: conv2.id, ...m, status: 'delivered' },
    });
  }

  // Messages — conv3 (Ali trademark)
  const msgs3 = [
    { participantId: partAli.id, direction: 'inbound' as const, content: 'Hello, I want to register the trademark "Al-Noor Sweets" for my bakery chain. What is the process?', createdAt: ago(167) },
    { participantId: partBot3.id, direction: 'outbound' as const, content: 'Hi Ali! To register a trademark in the UAE, you need to file with the Ministry of Economy. The process involves: 1) Trademark search to check availability, 2) Filing the application with required documents, 3) Examination period (about 30 days), 4) Publication in two local newspapers, 5) Registration certificate issuance. The total timeline is typically 6-8 months. Shall I start with the availability search?', createdAt: ago(167), tokenUsage: 620 },
    { participantId: partAli.id, direction: 'inbound' as const, content: 'Yes please, go ahead with the search.', createdAt: ago(166) },
    { participantId: partBot3.id, direction: 'outbound' as const, content: 'I have completed a preliminary search. "Al-Noor Sweets" appears available in Class 30 (food products) and Class 35 (retail services). I recommend registering in both classes for maximum protection. I have prepared the application documents for your review.', createdAt: ago(160), tokenUsage: 480 },
  ];

  for (const m of msgs3) {
    await prisma.message.create({
      data: { conversationId: conv3.id, ...m, status: 'delivered' },
    });
  }

  // Messages — conv4 (Fatima debt collection)
  const msgs4 = [
    { participantId: partFatima.id, direction: 'inbound' as const, content: 'A client owes me 150,000 AED for 6 months. What are my options?', createdAt: ago(23) },
    { participantId: partBot4.id, direction: 'outbound' as const, content: 'Fatima, you have several options: 1) Send a formal legal notice (most cost-effective first step), 2) File a case with the Dubai Courts, or 3) Use the DIFC Small Claims Tribunal if applicable. Do you have a signed contract or invoices as proof of the debt?', createdAt: ago(23), tokenUsage: 390 },
    { participantId: partFatima.id, direction: 'inbound' as const, content: 'Yes I have signed invoices and WhatsApp messages confirming the work was done.', createdAt: ago(22) },
    { participantId: partBot4.id, direction: 'outbound' as const, content: 'That is strong evidence. I recommend starting with a formal legal notice giving 15 days to pay. This resolves about 60% of cases without court involvement. If they do not respond, we can file an Order of Payment case which is faster than a full civil suit. Shall I draft the legal notice?', createdAt: ago(22), tokenUsage: 440 },
  ];

  for (const m of msgs4) {
    await prisma.message.create({
      data: { conversationId: conv4.id, ...m, status: 'delivered' },
    });
  }

  console.log('[seed] Conversations, participants, messages seeded.');

  // ── Usage Logs ───────────────────────────────────────────

  const usageLogs = [
    { provider: 'anthropic', model: 'claude-sonnet-4-20250514', requestType: 'chat', promptTokens: 1200, completionTokens: 320, totalTokens: 1520, costUsd: 0.01216, latencyMs: 1800, createdAt: ago(71) },
    { provider: 'anthropic', model: 'claude-sonnet-4-20250514', requestType: 'chat', promptTokens: 2100, completionTokens: 580, totalTokens: 2680, costUsd: 0.02144, latencyMs: 2400, createdAt: ago(70) },
    { provider: 'anthropic', model: 'claude-sonnet-4-20250514', requestType: 'chat', promptTokens: 1800, completionTokens: 420, totalTokens: 2220, costUsd: 0.01776, latencyMs: 2100, createdAt: ago(48) },
    { provider: 'anthropic', model: 'claude-haiku-4-5-20251001', requestType: 'chat', promptTokens: 900, completionTokens: 290, totalTokens: 1190, costUsd: 0.00297, latencyMs: 800, createdAt: ago(47) },
    { provider: 'anthropic', model: 'claude-sonnet-4-20250514', requestType: 'chat', promptTokens: 2400, completionTokens: 510, totalTokens: 2910, costUsd: 0.02328, latencyMs: 2600, createdAt: ago(46) },
    { provider: 'anthropic', model: 'claude-sonnet-4-20250514', requestType: 'chat', promptTokens: 2800, completionTokens: 620, totalTokens: 3420, costUsd: 0.02736, latencyMs: 3100, createdAt: ago(167) },
    { provider: 'anthropic', model: 'claude-sonnet-4-20250514', requestType: 'chat', promptTokens: 2200, completionTokens: 480, totalTokens: 2680, costUsd: 0.02144, latencyMs: 2300, createdAt: ago(160) },
    { provider: 'anthropic', model: 'claude-haiku-4-5-20251001', requestType: 'classification', promptTokens: 400, completionTokens: 50, totalTokens: 450, costUsd: 0.00112, latencyMs: 350, createdAt: ago(23) },
    { provider: 'anthropic', model: 'claude-sonnet-4-20250514', requestType: 'chat', promptTokens: 1600, completionTokens: 390, totalTokens: 1990, costUsd: 0.01592, latencyMs: 1900, createdAt: ago(23) },
    { provider: 'anthropic', model: 'claude-sonnet-4-20250514', requestType: 'chat', promptTokens: 1900, completionTokens: 440, totalTokens: 2340, costUsd: 0.01872, latencyMs: 2200, createdAt: ago(22) },
    { provider: 'openai', model: 'gpt-4o', requestType: 'embedding', promptTokens: 8000, completionTokens: 0, totalTokens: 8000, costUsd: 0.02000, latencyMs: 600, createdAt: ago(50) },
    { provider: 'openai', model: 'gpt-4o', requestType: 'embedding', promptTokens: 6500, completionTokens: 0, totalTokens: 6500, costUsd: 0.01625, latencyMs: 500, createdAt: ago(30) },
  ];

  for (const u of usageLogs) {
    await prisma.usageLog.create({ data: u });
  }

  console.log('[seed] Usage logs seeded.');

  // ── Skills ───────────────────────────────────────────────

  const skillsData = [
    { slug: 'email-writer', displayName: 'Email Writer', description: 'Drafts professional client emails — MOMs, meeting invites, project updates.', sourceType: 'builtin' as const, enabled: true },
    { slug: 'expense-logger', displayName: 'Expense Logger', description: 'Logs and categorizes business expenses from receipts and invoices.', sourceType: 'builtin' as const, enabled: true },
    { slug: 'crm-updater', displayName: 'CRM Updater', description: 'Creates and updates contacts and opportunities in GoHighLevel.', sourceType: 'builtin' as const, enabled: true },
    { slug: 'receipt-analyzer', displayName: 'Receipt Analyzer', description: 'Extracts structured data from receipt images and text.', sourceType: 'builtin' as const, enabled: true },
    { slug: 'meeting-summary', displayName: 'Meeting Summary', description: 'Summarizes meeting transcripts into action items and key decisions.', sourceType: 'builtin' as const, enabled: false },
  ];

  for (const s of skillsData) {
    const skill = await prisma.skill.create({ data: s });
    const version = await prisma.skillVersion.create({
      data: {
        skillId: skill.id,
        version: '1.0.0',
        codeHash: codeHash(`${s.slug}-v1.0.0`),
        config: { timeout: 30000, maxTokens: 4096 },
        changelog: 'Initial release',
      },
    });
    await prisma.skill.update({ where: { id: skill.id }, data: { currentVersionId: version.id } });

    await prisma.skillVettingResult.create({
      data: {
        skillVersionId: version.id,
        result: s.enabled ? 'passed' : 'pending',
        reviewerType: 'system',
        reasons: s.enabled ? ['No dangerous APIs used', 'Code passes static analysis'] : ['Awaiting review'],
        detectedRisks: [],
        codeHash: version.codeHash,
      },
    });
  }

  console.log('[seed] Skills seeded.');

  // ── Memory Records ───────────────────────────────────────

  await prisma.memoryRecord.createMany({
    data: [
      { namespace: 'client_profile', subjectKey: 'ahmed_biz', value: { name: 'Ahmed Al-Farsi', interests: ['commercial leasing', 'business setup'], language: 'en' }, summary: 'Business owner looking at commercial leases in Business Bay', sourceConversationId: conv1.id, createdAt: ago(71) },
      { namespace: 'client_profile', subjectKey: 'sara_legal', value: { name: 'Sara Khan', interests: ['employment law', 'non-compete clauses'], language: 'en' }, summary: 'Professional reviewing employment contract terms', sourceConversationId: conv2.id, createdAt: ago(47) },
      { namespace: 'client_profile', subjectKey: 'ali_noor', value: { name: 'Ali Noor', interests: ['trademark registration', 'IP protection'], language: 'en' }, summary: 'Bakery chain owner seeking trademark registration', sourceConversationId: conv3.id, createdAt: ago(167) },
      { namespace: 'client_profile', subjectKey: 'fatima_m', value: { name: 'Fatima Mahmoud', interests: ['debt collection', 'commercial disputes'], language: 'en' }, summary: 'Business owner with outstanding receivable of 150K AED', sourceConversationId: conv4.id, createdAt: ago(23) },
      { namespace: 'legal_context', subjectKey: 'uae_noncompete', value: { law: 'Federal Decree-Law No. 33 of 2021', article: '10', summary: 'Non-compete must be reasonable in scope, geography, and duration' }, summary: 'UAE non-compete law reference', createdAt: ago(46) },
    ],
  });

  console.log('[seed] Memory records seeded.');

  // ── Integrations ─────────────────────────────────────────

  await prisma.integration.createMany({
    data: [
      { name: 'Telegram Bot', type: 'telegram', config: { botUsername: 'NexClawBot' }, status: 'active', lastSyncAt: ago(1) },
      { name: 'GoHighLevel CRM', type: 'ghl', config: { locationId: 'loc_demo_001' }, status: 'active', lastSyncAt: ago(2) },
      { name: 'Google Sheets Ledger', type: 'google_sheets', config: { spreadsheetId: 'sheet_demo_001' }, status: 'active', lastSyncAt: ago(12) },
      { name: 'SendGrid Email', type: 'email', config: { fromAddress: 'legal@nexclaw.com' }, status: 'inactive', lastError: null },
    ],
  });

  console.log('[seed] Integrations seeded.');

  // ── Jobs ─────────────────────────────────────────────────

  await prisma.job.createMany({
    data: [
      { queueName: 'ai', jobType: 'process_message', payload: { conversationId: conv1.id }, status: 'completed', attempts: 1, startedAt: ago(70), completedAt: ago(70), createdAt: ago(70) },
      { queueName: 'ai', jobType: 'process_message', payload: { conversationId: conv2.id }, status: 'completed', attempts: 1, startedAt: ago(46), completedAt: ago(46), createdAt: ago(46) },
      { queueName: 'integrations', jobType: 'sync_ghl_contact', payload: { contactEmail: 'ahmed@example.com' }, status: 'completed', attempts: 1, startedAt: ago(69), completedAt: ago(69), createdAt: ago(69) },
      { queueName: 'ai', jobType: 'process_message', payload: { conversationId: conv4.id }, status: 'completed', attempts: 1, startedAt: ago(22), completedAt: ago(22), createdAt: ago(22) },
      { queueName: 'ai', jobType: 'generate_followup', payload: { conversationId: conv1.id }, status: 'pending', createdAt: ago(1) },
      { queueName: 'integrations', jobType: 'export_receipt', payload: { receiptId: 'pending' }, status: 'failed', attempts: 3, maxAttempts: 3, errorDetails: { message: 'Google Sheets API rate limit exceeded' }, createdAt: ago(6) },
    ],
  });

  console.log('[seed] Jobs seeded.');

  // ── GHL Action Logs ──────────────────────────────────────

  await prisma.ghlActionLog.createMany({
    data: [
      { actionType: 'search_contact', contactId: null, requestPayload: { query: 'ahmed@example.com' }, responsePayload: { found: false }, statusCode: 200, success: true, latencyMs: 340, createdAt: ago(70) },
      { actionType: 'create_contact', contactId: 'ghl_ct_001', requestPayload: { email: 'ahmed@example.com', name: 'Ahmed Al-Farsi' }, responsePayload: { id: 'ghl_ct_001' }, statusCode: 200, success: true, latencyMs: 520, createdAt: ago(70) },
      { actionType: 'create_opportunity', contactId: 'ghl_ct_001', opportunityId: 'ghl_opp_001', requestPayload: { name: 'Office Lease Review', value: 5000 }, responsePayload: { id: 'ghl_opp_001' }, statusCode: 200, success: true, latencyMs: 480, createdAt: ago(69) },
      { actionType: 'search_contact', contactId: null, requestPayload: { query: 'fatima@example.com' }, responsePayload: { found: false }, statusCode: 200, success: true, latencyMs: 310, createdAt: ago(22) },
      { actionType: 'create_contact', contactId: 'ghl_ct_002', requestPayload: { email: 'fatima@example.com', name: 'Fatima Mahmoud' }, responsePayload: { id: 'ghl_ct_002' }, statusCode: 200, success: true, latencyMs: 490, createdAt: ago(22) },
      { actionType: 'add_note', contactId: 'ghl_ct_002', requestPayload: { body: 'Debt collection case — 150K AED outstanding' }, responsePayload: { id: 'note_001' }, statusCode: 200, success: true, latencyMs: 380, createdAt: ago(22) },
    ],
  });

  console.log('[seed] GHL action logs seeded.');

  // ── Sub-Agent Tasks ──────────────────────────────────────

  await prisma.subAgentTask.createMany({
    data: [
      { agentName: 'legal-research', taskType: 'search_law', input: { query: 'UAE non-compete enforceability' }, output: { articles: ['Art. 10, FDL 33/2021'] }, status: 'completed', attempts: 1, startedAt: ago(46), completedAt: ago(46), createdAt: ago(46) },
      { agentName: 'document-drafter', taskType: 'draft_email', input: { type: 'counter_proposal', context: 'commercial lease' }, output: { draftId: 'draft_001' }, status: 'completed', attempts: 1, startedAt: ago(48), completedAt: ago(48), createdAt: ago(48) },
      { agentName: 'receipt-processor', taskType: 'extract_receipt', input: { fileUrl: 'https://storage.example.com/receipt_001.jpg' }, output: { vendor: 'Office Supplies Co', amount: 2350, currency: 'AED' }, status: 'completed', attempts: 1, startedAt: ago(30), completedAt: ago(30), createdAt: ago(30) },
      { agentName: 'crm-sync', taskType: 'sync_contact', input: { email: 'ahmed@example.com' }, status: 'running', attempts: 1, startedAt: ago(0.5), createdAt: ago(0.5) },
      { agentName: 'follow-up-generator', taskType: 'generate_recommendations', input: { conversationId: conv1.id }, status: 'queued', createdAt: ago(0.1) },
    ],
  });

  console.log('[seed] Sub-agent tasks seeded.');

  // ── Receipt Extractions + Ledger Exports ─────────────────

  const receipt1 = await prisma.receiptExtraction.create({
    data: {
      conversationId: conv1.id,
      externalUserId: '900001',
      sourceChannel: 'telegram',
      fileName: 'office_supplies_receipt.jpg',
      fileType: 'image/jpeg',
      extractedData: { vendor: 'Office Supplies Co', amount: 2350, currency: 'AED', date: '2026-03-28', items: ['Printer paper x10', 'Ink cartridges x4'] },
      category: 'office_supplies',
      confidence: 0.94,
      status: 'exported',
      createdAt: ago(30),
    },
  });

  await prisma.ledgerExport.create({
    data: {
      receiptExtractionId: receipt1.id,
      spreadsheetId: 'sheet_demo_001',
      sheetName: 'Mar 2026',
      rowRange: 'A15:H15',
      exportedData: { vendor: 'Office Supplies Co', amount: 2350, category: 'office_supplies' },
      status: 'exported',
      exportedAt: ago(29),
    },
  });

  await prisma.receiptExtraction.create({
    data: {
      externalUserId: '900004',
      sourceChannel: 'telegram',
      fileName: 'restaurant_receipt.pdf',
      fileType: 'application/pdf',
      extractedData: { vendor: 'The Kitchen', amount: 680, currency: 'AED', date: '2026-04-01', items: ['Business lunch x4'] },
      category: 'meals_entertainment',
      confidence: 0.89,
      status: 'extracted',
      createdAt: ago(10),
    },
  });

  await prisma.receiptExtraction.create({
    data: {
      externalUserId: '900002',
      sourceChannel: 'telegram',
      fileName: 'blurry_receipt.jpg',
      fileType: 'image/jpeg',
      status: 'failed',
      errorDetails: 'OCR confidence below threshold (0.32). Image quality too low.',
      createdAt: ago(5),
    },
  });

  console.log('[seed] Receipt extractions and ledger exports seeded.');

  // ── System Settings ──────────────────────────────────────

  await prisma.systemSetting.createMany({
    data: [
      { key: 'ai.default_model', value: '"claude-sonnet-4-20250514"', description: 'Default AI model for conversations' },
      { key: 'ai.max_tokens', value: '4096', description: 'Maximum tokens per AI response' },
      { key: 'ai.temperature', value: '0.3', description: 'AI model temperature' },
      { key: 'routing.complexity_threshold', value: '0.7', description: 'Complexity score above which to route to Opus' },
      { key: 'feature.receipt_extraction', value: 'true', description: 'Enable receipt extraction feature' },
      { key: 'feature.followup_recommendations', value: 'true', description: 'Enable follow-up recommendation engine' },
      { key: 'feature.ghl_integration', value: 'true', description: 'Enable GoHighLevel CRM integration' },
      { key: 'limits.daily_messages', value: '500', description: 'Max messages per day across all channels' },
    ],
  });

  console.log('[seed] System settings seeded.');

  // ── Follow-Up Recommendations ────────────────────────────

  await prisma.followUpRecommendation.createMany({
    data: [
      {
        conversationId: conv1.id,
        externalUserId: '900001',
        contactIdentifier: 'ahmed_biz',
        contactName: 'Ahmed Al-Farsi',
        reason: 'Pending action',
        reasonDetail: 'Counter-proposal email was drafted but Ahmed has not confirmed if he sent it to the landlord.',
        suggestedMessage: 'Hi Ahmed, just following up — did you get a chance to review and send the counter-proposal to your landlord? Let me know if you need any changes.',
        priority: 'high',
        nextActionDate: new Date('2026-04-05'),
        channel: 'telegram',
        status: 'pending_review',
        createdAt: ago(24),
      },
      {
        conversationId: conv2.id,
        externalUserId: '900002',
        contactIdentifier: 'sara_legal',
        contactName: 'Sara Khan',
        reason: 'Awaiting decision',
        reasonDetail: 'Sara was advised to negotiate non-compete terms. No update received on employer response.',
        suggestedMessage: 'Hi Sara, any update on the non-compete negotiation with your employer? Happy to review their counter-offer if needed.',
        priority: 'medium',
        nextActionDate: new Date('2026-04-06'),
        channel: 'telegram',
        status: 'draft',
        createdAt: ago(12),
      },
      {
        conversationId: conv3.id,
        externalUserId: 'ali@alnoorsweets.com',
        contactIdentifier: 'ali@alnoorsweets.com',
        contactName: 'Ali Noor',
        reason: 'Process milestone',
        reasonDetail: 'Trademark application was filed. 30-day examination period should be ending soon.',
        suggestedMessage: 'Hi Ali, the examination period for your "Al-Noor Sweets" trademark should be concluding soon. I will check the status and update you.',
        priority: 'medium',
        nextActionDate: new Date('2026-04-08'),
        channel: 'email',
        status: 'approved',
        approvedAt: ago(6),
        createdAt: ago(48),
      },
      {
        conversationId: conv4.id,
        externalUserId: '900004',
        contactIdentifier: 'fatima_m',
        contactName: 'Fatima Mahmoud',
        reason: 'Urgent — time sensitive',
        reasonDetail: 'Legal notice needs to be sent promptly. Fatima agreed to proceed but has not confirmed receipt of the draft.',
        suggestedMessage: 'Hi Fatima, I have the legal notice draft ready. Would you like to review it now so we can send it out this week?',
        priority: 'urgent',
        nextActionDate: new Date('2026-04-04'),
        channel: 'telegram',
        status: 'pending_review',
        createdAt: ago(6),
      },
    ],
  });

  console.log('[seed] Follow-up recommendations seeded.');

  // ── Audit Logs ───────────────────────────────────────────

  await prisma.auditLog.createMany({
    data: [
      { actorId: adminId, actorType: 'admin', action: 'admin.login', metadata: { email: 'admin00123456@mail.com' }, ipAddress: '192.168.1.10', createdAt: ago(72) },
      { actorId: adminId, actorType: 'admin', action: 'skill.enable', targetType: 'skill', targetId: 'email-writer', metadata: { slug: 'email-writer' }, createdAt: ago(71) },
      { actorType: 'system', action: 'conversation.create', targetType: 'conversation', targetId: conv1.id, metadata: { channel: 'telegram' }, createdAt: ago(71) },
      { actorType: 'system', action: 'conversation.create', targetType: 'conversation', targetId: conv2.id, metadata: { channel: 'telegram' }, createdAt: ago(47) },
      { actorType: 'system', action: 'integration.sync', targetType: 'integration', targetId: 'ghl', metadata: { contactsSynced: 2 }, createdAt: ago(22) },
      { actorId: adminId, actorType: 'admin', action: 'settings.update', targetType: 'system_setting', targetId: 'ai.default_model', metadata: { oldValue: 'claude-haiku-4-5-20251001', newValue: 'claude-sonnet-4-20250514' }, createdAt: ago(10) },
      { actorType: 'system', action: 'receipt.extract', targetType: 'receipt_extraction', targetId: receipt1.id, metadata: { status: 'exported' }, createdAt: ago(30) },
      { actorId: adminId, actorType: 'admin', action: 'followup.approve', targetType: 'followup_recommendation', metadata: { contactName: 'Ali Noor' }, createdAt: ago(6) },
    ],
  });

  console.log('[seed] Audit logs seeded.');
}

async function main() {
  await clearAllExceptAdmins();
  await seedData();
  console.log('\n[seed] All done! Database seeded with demo data.');
}

main()
  .catch((err) => {
    console.error('[seed] Error:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
