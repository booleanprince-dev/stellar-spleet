# Spleet | Automatic Split Payments for Informal Workers

## Project Description
Spleet is a non-custodial, programmable split-payment platform on Stellar/Soroban. A team sets a standing split agreement — who gets what share — before a job starts. When the client pays the lump sum into a Spleet contract, funds instantly and automatically distribute to each worker's wallet exactly as agreed, with no intermediary holding the money.

Because Spleet is non-custodial, no single person ever controls the full payment — funds move directly from payer to contract to each worker, removing the point where skimming or delay happens. Every split is recorded on-chain, giving both the team and the client a permanent, verifiable record.

## 🧩 Problem Statement
What specific problem are you solving? Who is affected and why does it matter?
In the Philippines' informal labor economy, work is often done by small teams — construction crews under pakyaw (lump-sum) contracts, repair technicians, event-based creative crews — where one team lead receives the full payment and is trusted to divide it fairly among the rest.

This setup is prone to wage shortchanging. Workers often receive less than agreed, face payment delays, and have no record to dispute discrepancies. Since splits are usually calculated and paid out manually in cash or GCash, there's no transparent way to verify what each worker was owed versus what they got. The most vulnerable team members — laborers, helpers, junior techs — carry the most risk with the least recourse, while clients paying the lump sum have no visibility into whether their money was distributed fairly.

## 🌟 Target Users
Primary: Informal labor crews on lump-sum arrangements, especially construction crews (foreman, masons, laborers) where wage shortchanging is common. Leads get less administrative hassle and suspicion; workers get guaranteed, verifiable, on-time pay.
Secondary: Independent service teams, like aircon repair techs, showing the model works for any small, trust-based work group.
B2B adopter: Contractors and businesses hiring informal labor teams, who gain a transparent, auditable record that workers are paid fairly — useful for reputation and compliance, with no custodial burden on their end.

## 🚀 Setup Instructions
git clone https://github.com/booleanprince-dev/stellar-spleet.git

cd frontend
pnpm install
pnpm build
pnpm start

<img width="782" height="374" alt="spleet" src="https://github.com/user-attachments/assets/d78ead6d-5f3f-4342-b0a1-588eb87ea6fb" />

## 👨‍💻 Team
| Name | Role | GitHub |
|---|---|---|
| Rome Cañete | Developer/Fullstack/Blockchain | @booleanprince-dev |

## 📜 License
MIT
