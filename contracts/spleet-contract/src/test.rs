#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{StellarAssetClient, TokenClient},
    Address, Env, String, Vec,
};

fn make_str(env: &Env, s: &str) -> String {
    String::from_str(env, s)
}

fn setup_token(env: &Env, admin: &Address) -> Address {
    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    sac.address()
}

fn mint(env: &Env, token: &Address, admin: &Address, to: &Address, amount: i128) {
    StellarAssetClient::new(env, token).mint(to, &amount);
}

fn balance(env: &Env, token: &Address, who: &Address) -> i128 {
    TokenClient::new(env, token).balance(who)
}

fn register_contract(env: &Env) -> SpleetContractClient {
    let id = env.register(SpleetContract, ());
    SpleetContractClient::new(env, &id)
}

// ── happy path ────────────────────────────────────────────────────────────────

#[test]
fn test_create_and_pay() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let lead = Address::generate(&env);
    let payer = Address::generate(&env);
    let m1 = Address::generate(&env);
    let m2 = Address::generate(&env);
    let m3 = Address::generate(&env);

    let token = setup_token(&env, &admin);
    mint(&env, &token, &admin, &payer, 1_000_000_000); // 100 XLM in stroops-equivalent

    let client = register_contract(&env);
    client.initialize(&admin);

    let members = vec![
        &env,
        SplitMember {
            wallet: m1.clone(),
            label: make_str(&env, "Alice"),
            bps: 5000, // 50%
        },
        SplitMember {
            wallet: m2.clone(),
            label: make_str(&env, "Bob"),
            bps: 3000, // 30%
        },
        SplitMember {
            wallet: m3.clone(),
            label: make_str(&env, "Carol"),
            bps: 2000, // 20%
        },
    ];

    let id = make_str(&env, "test0001");
    client.create_agreement(&lead, &id, &members, &token, &1_000_000_000);

    let amount: i128 = 1_000_000_000;
    let record = client.pay(&payer, &id, &amount);

    assert_eq!(balance(&env, &token, &m1), 500_000_000);
    assert_eq!(balance(&env, &token, &m2), 300_000_000);
    assert_eq!(balance(&env, &token, &m3), 200_000_000);
    assert_eq!(balance(&env, &token, &payer), 0);
    assert_eq!(record.total_paid, amount);
    assert_eq!(record.payouts.len(), 3);

    let agreement = client.get_agreement(&id);
    assert_eq!(agreement.status, 1); // paid
}

// ── invalid bps ───────────────────────────────────────────────────────────────

#[test]
#[should_panic(expected = "bps must sum to 10000")]
fn test_invalid_bps() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let lead = Address::generate(&env);
    let m1 = Address::generate(&env);
    let m2 = Address::generate(&env);
    let token = setup_token(&env, &admin);

    let client = register_contract(&env);
    client.initialize(&admin);

    let members = vec![
        &env,
        SplitMember {
            wallet: m1.clone(),
            label: make_str(&env, "Alice"),
            bps: 6000, // 60% — intentionally wrong
        },
        SplitMember {
            wallet: m2.clone(),
            label: make_str(&env, "Bob"),
            bps: 3000, // 30%  → total = 9000, not 10000
        },
    ];

    client.create_agreement(&lead, &make_str(&env, "badbps01"), &members, &token, &0);
}

// ── double pay ────────────────────────────────────────────────────────────────

#[test]
#[should_panic(expected = "agreement is not open")]
fn test_double_pay() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let lead = Address::generate(&env);
    let payer = Address::generate(&env);
    let m1 = Address::generate(&env);
    let m2 = Address::generate(&env);

    let token = setup_token(&env, &admin);
    mint(&env, &token, &admin, &payer, 2_000_000_000);

    let client = register_contract(&env);
    client.initialize(&admin);

    let members = vec![
        &env,
        SplitMember {
            wallet: m1.clone(),
            label: make_str(&env, "Alice"),
            bps: 5000,
        },
        SplitMember {
            wallet: m2.clone(),
            label: make_str(&env, "Bob"),
            bps: 5000,
        },
    ];

    let id = make_str(&env, "dbl00001");
    client.create_agreement(&lead, &id, &members, &token, &1_000_000_000);

    let amount: i128 = 1_000_000_000;
    client.pay(&payer, &id, &amount);
    // Second payment should panic
    client.pay(&payer, &id, &amount);
}

// ── cancel ────────────────────────────────────────────────────────────────────

#[test]
fn test_cancel_agreement() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let lead = Address::generate(&env);
    let m1 = Address::generate(&env);
    let m2 = Address::generate(&env);
    let token = setup_token(&env, &admin);

    let client = register_contract(&env);
    client.initialize(&admin);

    let members = vec![
        &env,
        SplitMember {
            wallet: m1.clone(),
            label: make_str(&env, "Alice"),
            bps: 5000,
        },
        SplitMember {
            wallet: m2.clone(),
            label: make_str(&env, "Bob"),
            bps: 5000,
        },
    ];

    let id = make_str(&env, "cancel01");
    client.create_agreement(&lead, &id, &members, &token, &0);
    client.cancel_agreement(&id);

    let agreement = client.get_agreement(&id);
    assert_eq!(agreement.status, 2); // cancelled
}

// ── dust remainder goes to last member ────────────────────────────────────────

#[test]
fn test_dust_remainder() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let lead = Address::generate(&env);
    let payer = Address::generate(&env);
    let m1 = Address::generate(&env);
    let m2 = Address::generate(&env);

    let token = setup_token(&env, &admin);
    // pay 3 units with 50/50 split — integer div: each gets 1, remainder 1 goes to last
    mint(&env, &token, &admin, &payer, 3);

    let client = register_contract(&env);
    client.initialize(&admin);

    let members = vec![
        &env,
        SplitMember {
            wallet: m1.clone(),
            label: make_str(&env, "Alice"),
            bps: 5000,
        },
        SplitMember {
            wallet: m2.clone(),
            label: make_str(&env, "Bob"),
            bps: 5000,
        },
    ];

    let id = make_str(&env, "dust0001");
    client.create_agreement(&lead, &id, &members, &token, &3);
    client.pay(&payer, &id, &3);

    assert_eq!(balance(&env, &token, &m1), 1);
    assert_eq!(balance(&env, &token, &m2), 2); // gets remainder
}
