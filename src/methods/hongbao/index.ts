import { Address, Signer, type AddressLike } from "../../crypto/address";
import type { U64Like } from "../../crypto/bytes";
import { IdlName, IdlProvider } from "../../idl/index";
import { buildEntry, buildView, type EntryOptions, type ViewOptions } from "../common";

const provider = new IdlProvider(IdlName.Hongbao);

export interface HongbaoRules {
  credentialId?: string;
  recipients?: AddressLike[];
  expiresAtMs?: U64Like;
}
export type HongbaoAllocation = "Equal" | "Lucky";

export type HongbaoPrize = { variant: "Token"; value: { asset: AddressLike } };

interface PrizeParam {
  prize: HongbaoPrize;
}

export function createEqualHongbao(params: EntryOptions & PrizeParam & {
  creator: AddressLike; totalAmount: U64Like; claimCount: U64Like; rules: HongbaoRules; message?: string | null;
}) {
  return hongbaoEntry("CreateEqualHongbao", params);
}

export function createLuckyHongbao(params: EntryOptions & PrizeParam & {
  creator: AddressLike; totalAmount: U64Like; claimCount: U64Like; rules: HongbaoRules; message?: string | null;
}) {
  return hongbaoEntry("CreateLuckyHongbao", params);
}

/** Creates a Hongbao restricted to holders of every listed VC credential. */
export function createCredentialHongbao(params: EntryOptions & PrizeParam & {
  creator: AddressLike; totalAmount: U64Like; claimCount: U64Like;
  allocation: HongbaoAllocation; credentialIds: readonly string[];
  expiresAtMs?: U64Like | null; message?: string | null;
}) {
  return entry("CreateCredentialHongbao", params, {
    creator: new Signer(params.creator),
    prize: normalizePrize(params.prize),
    total_amount: BigInt(params.totalAmount),
    claim_count: BigInt(params.claimCount),
    allocation: params.allocation,
    credential_ids: [...params.credentialIds],
    expires_at_ms: params.expiresAtMs == null ? null : BigInt(params.expiresAtMs),
    message: params.message ?? null,
  }, params.creator);
}

export function createSftHongbao(params: EntryOptions & PrizeParam & {
  creator: AddressLike; totalAmount: U64Like; claimCount: U64Like; allocation: HongbaoAllocation;
  sft: AddressLike; minAmount: U64Like; expiresAtMs?: U64Like | null; message?: string | null;
}) {
  return entry("CreateSftHongbao", params, {
    creator: new Signer(params.creator),
    prize: normalizePrize(params.prize),
    total_amount: BigInt(params.totalAmount),
    claim_count: BigInt(params.claimCount),
    allocation: params.allocation,
    sft: Address.from(params.sft),
    min_amount: BigInt(params.minAmount),
    expires_at_ms: params.expiresAtMs == null ? null : BigInt(params.expiresAtMs),
    message: params.message ?? null,
  }, params.creator);
}

export function claimHongbao(params: EntryOptions & { claimant: AddressLike; hongbaoId: AddressLike }) {
  return entry("ClaimHongbao", { ...params, payer: null }, {
    claimant: new Signer(params.claimant), hongbao_id: Address.from(params.hongbaoId),
  }, null);
}

export function refundHongbao(params: EntryOptions & { hongbaoId: AddressLike }) {
  return entry("RefundHongbao", params, { hongbao_id: Address.from(params.hongbaoId) });
}

/** Schedules an expired Hongbao refund for automatic processing. */
export function scheduleHongbaoRefund(params: EntryOptions & { hongbaoId: AddressLike }) {
  return entry("ScheduleHongbaoRefund", params, {
    hongbao_id: Address.from(params.hongbaoId),
  });
}

/** Runs a sponsored Hongbao refund task. */
export function runHongbaoRefund(params: EntryOptions & { hongbaoId: AddressLike }) {
  return entry("RunHongbaoRefund", { ...params, payer: null }, {
    hongbao_id: Address.from(params.hongbaoId),
  }, null);
}

export function runHongbaoCleanup(params: EntryOptions & { hongbaoId: AddressLike }) {
  return entry("RunHongbaoCleanup", { ...params, payer: null }, {
    hongbao_id: Address.from(params.hongbaoId),
  }, null);
}

export function hongbaoMessage(params: ViewOptions & { hongbaoId: AddressLike }) {
  return view("HongbaoMessage", { hongbao_id: Address.from(params.hongbaoId) });
}

export function hongbaoInfo(params: ViewOptions & { hongbaoId: AddressLike }) {
  return view("HongbaoInfo", { hongbao_id: Address.from(params.hongbaoId) });
}

export function hongbaoSettlement(params: ViewOptions & { hongbaoId: AddressLike }) {
  return view("HongbaoSettlement", { hongbao_id: Address.from(params.hongbaoId) });
}

export function canClaimHongbao(params: ViewOptions & { hongbaoId: AddressLike; claimant: AddressLike }) {
  return view("CanClaimHongbao", {
    hongbao_id: Address.from(params.hongbaoId), claimant: Address.from(params.claimant),
  });
}

function normalizePrize(prize: HongbaoPrize) {
  return { variant: prize.variant, value: { asset: Address.from(prize.value.asset) } };
}

function hongbaoEntry(
  method: "CreateEqualHongbao" | "CreateLuckyHongbao",
  params: EntryOptions & PrizeParam & { creator: AddressLike; totalAmount: U64Like; claimCount: U64Like; rules: HongbaoRules; message?: string | null },
) {
  return entry(method, params, {
    creator: new Signer(params.creator), prize: normalizePrize(params.prize),
    total_amount: BigInt(params.totalAmount), claim_count: BigInt(params.claimCount),
    rules: {
      credential_id: params.rules.credentialId,
      recipients: (params.rules.recipients ?? []).map(Address.from),
      expires_at_ms: params.rules.expiresAtMs === undefined ? undefined : BigInt(params.rules.expiresAtMs),
    },
    message: params.message ?? null,
  }, params.creator);
}

function entry(
  method: string,
  options: EntryOptions,
  args: Record<string, unknown>,
  defaultPayer: AddressLike | null = null,
) {
  return buildEntry(provider, method, args, options, defaultPayer);
}

function view(method: string, args: Record<string, unknown>) {
  return buildView(provider, method, args);
}
