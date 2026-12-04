"use client";

import { listOf, type Country, type ListOrPage } from "@/lib/types-hotels";
import { useApi } from "@/lib/use-api";

/** Turns country codes into names: ["AE", "EG"] -> "United Arab Emirates, Egypt". */
export function useCountryNames() {
  const { data } = useApi<ListOrPage<Country>>("/reference/countries");
  const countries = listOf(data);
  const nameOf = (code: string) => countries.find((c) => c._id === code)?.name ?? code;
  return { nameOf, namesOf: (codes: string[]) => codes.map(nameOf).join(", ") };
}