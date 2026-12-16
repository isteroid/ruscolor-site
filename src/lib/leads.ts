export type LeadInput = {
  name: string;
  contact: string;
  website: string;
  ral: string;
  finish: string;
  page?: string;
};

export type LeadPayload = {
  name: string;
  contact: string;
  website: string;
  RAL: string;
  Фактура: string;
  page?: string;
};

export function buildLeadPayload(input: LeadInput): LeadPayload {
  const payload: LeadPayload = {
    name: input.name.trim(),
    contact: input.contact.trim(),
    website: input.website,
    RAL: input.ral.trim(),
    Фактура: input.finish.trim(),
  };
  const page = input.page?.trim();
  if (page) payload.page = page;
  return payload;
}

export async function sendLead(
  endpoint: string,
  payload: LeadPayload,
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  const response = await fetchImpl(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  let data: { ok?: boolean } | null = null;
  try {
    data = (await response.json()) as { ok?: boolean };
  } catch {
    data = null;
  }

  if (!response.ok || data?.ok !== true) {
    throw new Error('lead failed');
  }
}
