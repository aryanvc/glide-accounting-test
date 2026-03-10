-- Run once in Supabase SQL Editor to seed the test bank with the current 8 questions.
-- Content uses Markdown so bullets and headings render correctly (e.g. ## Task, - item).
-- Idempotent: clears question_id on submissions, deletes questions, re-inserts.
update public.question_submissions set question_id = null where question_id is not null;
delete from public.questions;

insert into public.questions (sort_order, title, scenario_and_task, question_type) values
(0, 'Bank Reconciliation',
 E'Your client is an e-commerce company. You''ve been asked to perform a bank reconciliation for the month. Below are the figures from the bank statement and general ledger, plus a list of reconciling items.

**Figures:**
- Bank statement ending balance: $25,350
- General ledger cash balance: $24,580
- Outstanding checks: $1,320
- Deposit in transit: $900
- Bank service fee not recorded: $70
- Interest earned not recorded: $40
- Customer payment collected by bank not recorded: $380

**Task:** Reconcile the account and state whether the bank and book balances agree. Show your approach, calculations, and reasoning.',
 'bank_reconciliation'),
(1, 'Client message',
 E'You are the accountant for a U.S. e-commerce company. During monthly bank reconciliation you notice:
- The bank balance is $2,450 lower than the balance recorded in QuickBooks
- Stripe processing fees were not recorded in the accounting system
- The total missing fees for the month are $2,450

You need to inform the client before making adjustments.

## Task
Write a short message to the client explaining:
- What the issue is
- Why it happened
- What action you recommend

Your response should be professional and easy to understand for a non-accountant. Limit: 4–6 sentences.',
 'client_message'),
(2, 'Misclassified Expense',
 E'You are reviewing the books for a U.S. marketing agency during the monthly close.
- A $4,200 laptop purchase was recorded under Office Supplies in QuickBooks
- The laptop will be used by an employee for several years
- You believe the transaction may be classified incorrectly

You need to inform the client before making changes.

## Task
Write a short message explaining:
- What the issue is
- Why it may be incorrect
- What you recommend doing

Professional, non-accountant friendly. Limit: 4–6 sentences.',
 'client_message'),
(3, 'Duplicate Transaction',
 E'While reviewing bank transactions for a client, you notice that a $1,200 Stripe payout appears twice in QuickBooks. After checking the bank statement, you confirm that the payout only occurred once in the bank account. Revenue may be overstated. You need to notify the client before making adjustments.

## Task
Write a short message explaining:
- What the issue is
- Why it likely occurred
- What action you recommend

Professional, non-accountant friendly. Limit: 4–6 sentences.',
 'client_message'),
(4, 'Missing Revenue',
 E'You are reviewing Shopify payouts for a U.S. e-commerce client. You notice that $8,500 in Shopify payouts deposited into the bank account do not appear in QuickBooks. The company''s revenue may be understated. You want to confirm the issue with the client before recording the transactions.

## Task
Write a short message explaining:
- What the issue is
- Why it may have happened
- What action you recommend

Professional, non-accountant friendly. Limit: 4–6 sentences.',
 'client_message'),
(5, 'Large Suspicious Expense',
 E'During the monthly expense review, you notice a $3,750 charge from Best Buy on the company credit card. Most Best Buy purchases for this company are usually under $300 and relate to small office items. You want to confirm whether this purchase was a legitimate business expense before categorizing it.

## Task
Write a short message explaining:
- What you noticed
- Why you want clarification
- What information you need from them

Professional, non-accountant friendly. Limit: 4–6 sentences.',
 'client_message'),
(6, 'Revenue Recognition Issue',
 E'A SaaS client received $12,000 upfront from a customer for a 12-month subscription. You notice the entire $12,000 was recorded as revenue in the current month. However, the service will be delivered over the next 12 months. You want to inform the client about the proper accounting treatment.

## Task
Write a short message explaining:
- What the issue is
- Why this accounting treatment may not be correct
- What you recommend doing

Professional, non-accountant friendly. Limit: 4–6 sentences.',
 'client_message'),
(7, 'Bank Reconciliation Timing Difference',
 E'While performing the monthly bank reconciliation, you notice that a $2,100 vendor payment recorded in QuickBooks does not yet appear on the bank statement. After reviewing the date, you see that the payment was recorded on the last day of the month, which may explain the difference. You want to confirm whether this is simply a timing difference before completing the reconciliation.

## Task
Write a short message explaining:
- What you observed
- Why the difference might exist
- What action (if any) you recommend

Professional, non-accountant friendly. Limit: 4–6 sentences.',
 'client_message');
