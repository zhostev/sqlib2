"use client";

// React Query hooks (E6-2) — typed reads/writes through the gateway.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { DataSource, Factor, Gpu, Job, ModelMeta } from "./types";

// ---- Data sources (E6-3) --------------------------------------------------
export const useDataSources = () =>
  useQuery({ queryKey: ["data-sources"], queryFn: () => api.get<DataSource[]>("/api/data/sources") });

export function useSyncSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post(`/api/data/sources/${id}/sync`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["data-sources"] }),
  });
}

// ---- Factors (E6-4) -------------------------------------------------------
export const useFactors = () =>
  useQuery({ queryKey: ["factors"], queryFn: () => api.get<Factor[]>("/api/factors") });

export const useFactor = (id: string | null) =>
  useQuery({
    queryKey: ["factor", id],
    queryFn: () => api.get<Factor>(`/api/factors/${encodeURIComponent(id!)}`),
    enabled: !!id,
  });

// ---- Models (E6-5) --------------------------------------------------------
export const useModels = () =>
  useQuery({ queryKey: ["models"], queryFn: () => api.get<ModelMeta[]>("/api/models") });

// ---- Training + GPU (E6-6) ------------------------------------------------
export const useJobs = () =>
  useQuery({
    queryKey: ["jobs"],
    queryFn: () => api.get<Job[]>("/api/training/jobs"),
    refetchInterval: 5000, // baseline poll; WS provides the live deltas
  });

export const useGpu = () =>
  useQuery({
    queryKey: ["gpu"],
    queryFn: () => api.get<Gpu[]>("/api/gpu"),
    refetchInterval: 5000,
  });

export function useSubmitJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; qrun_yaml: string }) =>
      api.post<Job>("/api/training/jobs", body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["jobs"] }),
  });
}

export function useStopJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.del(`/api/training/jobs/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["jobs"] }),
  });
}
