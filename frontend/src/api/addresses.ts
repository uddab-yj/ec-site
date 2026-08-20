import { fetchAllPages, apiRequest } from "./httpClient";
import type { Address } from "../types";

interface RawAddress {
  id: string;
  postal_code: string;
  prefecture: string;
  city: string;
  town: string;
  block_number: string;
  building_name: string;
  room_number: string;
  recipient_name: string;
  is_default: boolean;
}

function toAddress(raw: RawAddress): Address {
  return {
    id: raw.id,
    postalCode: raw.postal_code,
    prefecture: raw.prefecture,
    city: raw.city,
    town: raw.town,
    blockNumber: raw.block_number,
    buildingName: raw.building_name,
    roomNumber: raw.room_number,
    recipientName: raw.recipient_name,
    isDefault: raw.is_default,
  };
}

export interface AddressInput {
  postalCode: string;
  prefecture: string;
  city: string;
  town: string;
  blockNumber: string;
  buildingName: string;
  roomNumber: string;
  recipientName: string;
  isDefault: boolean;
}

function toRawInput(input: AddressInput) {
  return {
    postal_code: input.postalCode,
    prefecture: input.prefecture,
    city: input.city,
    town: input.town,
    block_number: input.blockNumber,
    building_name: input.buildingName,
    room_number: input.roomNumber,
    recipient_name: input.recipientName,
    is_default: input.isDefault,
  };
}

export async function listAddresses(_userId: string): Promise<Address[]> {
  const raw = await fetchAllPages<RawAddress>("/users/me/addresses/");
  return raw.map(toAddress).sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
}

export async function createAddress(
  _userId: string,
  input: AddressInput
): Promise<Address> {
  const raw = await apiRequest<RawAddress>("/users/me/addresses/", {
    method: "POST",
    body: toRawInput(input),
  });
  return toAddress(raw);
}

export async function updateAddress(
  _userId: string,
  id: string,
  input: AddressInput
): Promise<Address> {
  const raw = await apiRequest<RawAddress>(`/users/me/addresses/${id}/`, {
    method: "PUT",
    body: toRawInput(input),
  });
  return toAddress(raw);
}

export async function deleteAddress(_userId: string, id: string): Promise<void> {
  await apiRequest(`/users/me/addresses/${id}/`, { method: "DELETE" });
}
