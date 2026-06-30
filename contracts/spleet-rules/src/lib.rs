#![no_std]

use soroban_sdk::{
    contract, contractimpl, contracttype, symbol_short, token::TokenClient, vec, Address, Env,
    MuxedAddress, String, Vec,
};

// ── Storage keys ─────────────────────────────────────────────────────────────

#[contracttype]
pub enum DataKey {
    Admin,
    Agreement(String),
    Payout(String),
}

// ── Domain types ─────────────────────────────────────────────────────────────

#[contracttype]
#[derive(Clone)]
pub struct SplitMember {
    pub wallet: Address,
    pub label: String,
    pub bps: u32,
}

#[contracttype]
#[derive(Clone)]
pub struct SplitAgreement {
    pub agreement_id: String,
    pub lead: Address,
    pub members: Vec<SplitMember>,
    pub token: Address,
    pub total_bps: u32,
    pub expected_amount: i128,
    pub status: u32, // 0 = open, 1 = paid, 2 = cancelled
    pub created_at: u64,
}

#[contracttype]
#[derive(Clone)]
pub struct MemberPayout {
    pub wallet: Address,
    pub amount: i128,
    pub label: String,
}

#[contracttype]
#[derive(Clone)]
pub struct PayoutRecord {
    pub agreement_id: String,
    pub payer: Address,
    pub total_paid: i128,
    pub payouts: Vec<MemberPayout>,
    pub paid_at: u64,
}

// ── TTL constants (in ledgers) ────────────────────────────────────────────────

const PERSISTENT_BUMP: u32 = 535_000; // ~1 year
const PERSISTENT_THRESHOLD: u32 = 267_500; // bump when below ~6 months

// ── Contract ─────────────────────────────────────────────────────────────────

#[contract]
pub struct SpleetContract;

#[contractimpl]
impl SpleetContract {
    /// One-time initializer. Sets the admin address in instance storage.
    pub fn initialize(env: Env, admin: Address) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("already initialized");
        }
        admin.require_auth();
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage()
            .instance()
            .extend_ttl(PERSISTENT_THRESHOLD, PERSISTENT_BUMP);
    }

    /// Create a new split agreement.
    /// The team lead must authorize this call.
    pub fn create_agreement(
        env: Env,
        lead: Address,
        agreement_id: String,
        members: Vec<SplitMember>,
        token: Address,
        expected_amount: i128,
    ) -> String {
        lead.require_auth();

        let len = members.len();
        if len < 2 {
            panic!("need at least 2 members");
        }
        if len > 10 {
            panic!("max 10 members");
        }

        // Validate bps sum and no duplicate wallets
        let mut total_bps: u32 = 0;
        for i in 0..len {
            let m = members.get(i).unwrap();
            total_bps = total_bps
                .checked_add(m.bps)
                .unwrap_or_else(|| panic!("bps overflow"));
            // Check for duplicates
            for j in (i + 1)..len {
                let other = members.get(j).unwrap();
                if m.wallet == other.wallet {
                    panic!("duplicate wallet address");
                }
            }
        }
        if total_bps != 10_000 {
            panic!("bps must sum to 10000");
        }

        let key = DataKey::Agreement(agreement_id.clone());
        if env.storage().persistent().has(&key) {
            panic!("agreement_id already exists");
        }

        let agreement = SplitAgreement {
            agreement_id: agreement_id.clone(),
            lead,
            members,
            token,
            total_bps,
            expected_amount,
            status: 0,
            created_at: env.ledger().timestamp(),
        };

        env.storage().persistent().set(&key, &agreement);
        env.storage()
            .persistent()
            .extend_ttl(&key, PERSISTENT_THRESHOLD, PERSISTENT_BUMP);

        env.events().publish(
            (symbol_short!("agreement"), symbol_short!("created")),
            agreement_id.clone(),
        );

        agreement_id
    }

    /// Pay a split agreement. Atomically distributes funds from payer to each
    /// member in a single transaction. The contract never holds funds.
    pub fn pay(env: Env, payer: Address, agreement_id: String, amount: i128) -> PayoutRecord {
        payer.require_auth();

        if amount <= 0 {
            panic!("amount must be positive");
        }

        let key = DataKey::Agreement(agreement_id.clone());
        let mut agreement: SplitAgreement = env
            .storage()
            .persistent()
            .get(&key)
            .unwrap_or_else(|| panic!("agreement not found"));

        if agreement.status != 0 {
            panic!("agreement is not open");
        }

        let token = TokenClient::new(&env, &agreement.token);
        let mut payouts: Vec<MemberPayout> = vec![&env];
        let mut distributed: i128 = 0;
        let member_count = agreement.members.len();

        for i in 0..member_count {
            let member = agreement.members.get(i).unwrap();
            let member_amount = if i == member_count - 1 {
                // Last member gets the remainder to handle integer division dust
                amount - distributed
            } else {
                (amount * member.bps as i128) / 10_000
            };

            let to: MuxedAddress = member.wallet.clone().into();
            token.transfer(&payer, &to, &member_amount);

            distributed += member_amount;
            payouts.push_back(MemberPayout {
                wallet: member.wallet.clone(),
                amount: member_amount,
                label: member.label.clone(),
            });
        }

        // Mark paid
        agreement.status = 1;
        env.storage().persistent().set(&key, &agreement);
        env.storage()
            .persistent()
            .extend_ttl(&key, PERSISTENT_THRESHOLD, PERSISTENT_BUMP);

        let payout_record = PayoutRecord {
            agreement_id: agreement_id.clone(),
            payer,
            total_paid: amount,
            payouts,
            paid_at: env.ledger().timestamp(),
        };

        let payout_key = DataKey::Payout(agreement_id.clone());
        env.storage()
            .persistent()
            .set(&payout_key, &payout_record);
        env.storage()
            .persistent()
            .extend_ttl(&payout_key, PERSISTENT_THRESHOLD, PERSISTENT_BUMP);

        env.events().publish(
            (symbol_short!("agreement"), symbol_short!("paid")),
            (agreement_id, amount),
        );

        payout_record
    }

    /// Cancel an open agreement. Only the lead can cancel.
    pub fn cancel_agreement(env: Env, agreement_id: String) {
        let key = DataKey::Agreement(agreement_id.clone());
        let mut agreement: SplitAgreement = env
            .storage()
            .persistent()
            .get(&key)
            .unwrap_or_else(|| panic!("agreement not found"));

        agreement.lead.require_auth();

        if agreement.status != 0 {
            panic!("agreement is not open");
        }

        agreement.status = 2;
        env.storage().persistent().set(&key, &agreement);
        env.storage()
            .persistent()
            .extend_ttl(&key, PERSISTENT_THRESHOLD, PERSISTENT_BUMP);

        env.events().publish(
            (symbol_short!("agreement"), symbol_short!("cancelled")),
            agreement_id,
        );
    }

    /// Read an agreement from persistent storage.
    pub fn get_agreement(env: Env, agreement_id: String) -> SplitAgreement {
        let key = DataKey::Agreement(agreement_id.clone());
        let agreement: SplitAgreement = env
            .storage()
            .persistent()
            .get(&key)
            .unwrap_or_else(|| panic!("agreement not found"));
        env.storage()
            .persistent()
            .extend_ttl(&key, PERSISTENT_THRESHOLD, PERSISTENT_BUMP);
        agreement
    }

    /// Read a payout record from persistent storage.
    pub fn get_payout(env: Env, agreement_id: String) -> PayoutRecord {
        let key = DataKey::Payout(agreement_id.clone());
        let record: PayoutRecord = env
            .storage()
            .persistent()
            .get(&key)
            .unwrap_or_else(|| panic!("payout not found"));
        env.storage()
            .persistent()
            .extend_ttl(&key, PERSISTENT_THRESHOLD, PERSISTENT_BUMP);
        record
    }
}

mod test;
