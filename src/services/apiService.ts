import type {Complaint, ComplaintAnalysis, ReplyTone} from '../types/business';

interface GenerateReplyRequest {
  ticket: Complaint;
  tone: ReplyTone;
  businessName: string;
}

interface AnalyzeComplaintRequest {
  ticket: Complaint;
  businessName: string;
}

export async function generateSupportReply({
  ticket,
  tone,
  businessName,
}: GenerateReplyRequest): Promise<string> {
  const response = await fetch('/api/generate-reply', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      ticketId: ticket.id,
      customer: ticket.customer,
      subject: ticket.subject,
      category: ticket.category,
      priority: ticket.priority,
      message: ticket.message,
      tone,
      businessName,
    }),
  });

  const data = (await response.json()) as {reply?: string; error?: string};
  if (!response.ok || !data.reply) {
    throw new Error(data.error || 'Could not generate a reply right now.');
  }
  return data.reply;
}

export async function analyzeCustomerComplaint({
  ticket,
  businessName,
}: AnalyzeComplaintRequest): Promise<ComplaintAnalysis> {
  const response = await fetch('/api/analyze-complaint', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      ticketId: ticket.id,
      customer: ticket.customer,
      subject: ticket.subject,
      category: ticket.category,
      priority: ticket.priority,
      message: ticket.message,
      businessName,
    }),
  });

  const data = (await response.json()) as {analysis?: ComplaintAnalysis; error?: string};
  if (!response.ok || !data.analysis) {
    throw new Error(data.error || 'Could not analyze this complaint right now.');
  }
  return data.analysis;
}
