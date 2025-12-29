#![allow(clippy::result_large_err)]

use anchor_lang::prelude::*;

declare_id!("Count3AcZucFDPSFBAeHkQ6AvttieKUkyJ8HiQGhQwe");

#[program]
pub mod anchorammfrontend {
    use super::*;

    pub fn close(_ctx: Context<CloseAnchorammfrontend>) -> Result<()> {
        Ok(())
    }

    pub fn decrement(ctx: Context<Update>) -> Result<()> {
        ctx.accounts.anchorammfrontend.count = ctx.accounts.anchorammfrontend.count.checked_sub(1).unwrap();
        Ok(())
    }

    pub fn increment(ctx: Context<Update>) -> Result<()> {
        ctx.accounts.anchorammfrontend.count = ctx.accounts.anchorammfrontend.count.checked_add(1).unwrap();
        Ok(())
    }

    pub fn initialize(_ctx: Context<InitializeAnchorammfrontend>) -> Result<()> {
        Ok(())
    }

    pub fn set(ctx: Context<Update>, value: u8) -> Result<()> {
        ctx.accounts.anchorammfrontend.count = value.clone();
        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitializeAnchorammfrontend<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,

    #[account(
  init,
  space = 8 + Anchorammfrontend::INIT_SPACE,
  payer = payer
    )]
    pub anchorammfrontend: Account<'info, Anchorammfrontend>,
    pub system_program: Program<'info, System>,
}
#[derive(Accounts)]
pub struct CloseAnchorammfrontend<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,

    #[account(
  mut,
  close = payer, // close account and return lamports to payer
    )]
    pub anchorammfrontend: Account<'info, Anchorammfrontend>,
}

#[derive(Accounts)]
pub struct Update<'info> {
    #[account(mut)]
    pub anchorammfrontend: Account<'info, Anchorammfrontend>,
}

#[account]
#[derive(InitSpace)]
pub struct Anchorammfrontend {
    count: u8,
}
