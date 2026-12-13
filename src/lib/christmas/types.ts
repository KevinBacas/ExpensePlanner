export interface ChristmasPerson {
  id: string;
  name: string;
}

export interface Participation {
  personId: string;
  cents: number;
}

export interface GiftPurchase {
  id: string;
  label: string;
  payments: Participation[];
}

export interface GiftDelivery {
  method: "envelope" | "transfer";
  paidById: string;
}

export interface ChristmasRecipient {
  personId: string;
  pledges: Participation[];
  purchases: GiftPurchase[];
  overrunShares: Participation[];
  delivery: GiftDelivery | null;
}

export interface ChristmasEdition {
  year: number;
  people: ChristmasPerson[];
  recipients: ChristmasRecipient[];
}
