# Workflows & State Machines
## Lead to student
Capture source -> duplicate check -> assign counsellor -> follow-up -> contact/consultation -> qualify -> collect documents -> convert to student -> preserve timeline. Lead states: New, Contacted, Qualified, Consultation Booked, Documents Pending, Converted, Lost.

## Application
Draft -> Documents Pending -> Ready to Submit -> Submitted -> Under Review -> Conditional Offer / Unconditional Offer / Rejected / Withdrawn. Block Ready to Submit while required documents are missing.

## Visa
Not Started -> Documents Pending -> Ready -> Submitted -> Interview -> Approved / Refused. Each transition requires note and audit event.

## Task
To Do -> In Progress -> Blocked -> In Progress -> Done. Track assignee, due date, priority and related record.

## Reception
Waiting -> Meeting -> Completed; alternate Waiting -> Cancelled. Visitor registration creates in-app notification; conversion creates a Walk-in lead.

## Finance
Installment states Upcoming, Due, Partially Paid, Paid, Overdue. Payment updates balance; block overpayment unless explicit credit/advance workflow.

## Attendance
Not Checked In -> Checked In -> Checked Out. Explicit authenticated action only.

## WhatsApp
Trigger -> template -> variable merge -> preview -> log `Preview only — Not Sent`. No send operation in demo.

## AI
Local deterministic rules -> suggestion and rationale -> human review -> optional create task. No autonomous admissions/visa/finance decision or communication.
