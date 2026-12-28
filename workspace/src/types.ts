export type LoanStatus = "on_loan" | "returned";

export interface LoanView {
  loanNo: string;
  toolId: string;
  toolName: string;
  memberId: string;
  memberName: string;
  checkedOutOn: string;
  dueOn: string;
  returnedOn: string | null;
  status: LoanStatus;
  note: string;
  createdAt: string;
}

export interface LoanPage {
  items: LoanView[];
  limit: number;
  nextCursor: string | null;
  total: number;
}

export interface ToolView {
  id: string;
  name: string;
  category: string;
  location: string;
  totalCopies: number;
  availableCopies: number;
}

export interface MemberView {
  id: string;
  name: string;
  tier: string;
}
