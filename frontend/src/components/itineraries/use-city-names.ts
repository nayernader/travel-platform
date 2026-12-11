"use client";

import { listOf, type City, type ListOrPage } from "@/lib/types-hotels";
import { useApi } from "@/lib/use-api";

/** Turns a city id into its name: "cairo" -> "Cairo". */
export function useCityNames() {
  const { data } = useApi<ListOrPage<City>>("/reference/cities");
  const cities = listOf(data);
  return (id: string) => cities.find((c) => c._id === id)?.name ?? id;
}