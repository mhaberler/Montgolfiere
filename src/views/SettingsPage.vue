<template>
  <div class="flex min-h-0 flex-1 flex-col bg-gray-50">
    <main class="flex-1 overflow-auto">
      <AppPageContent content-class="safe-bottom">
        <div class="space-y-3">
          <section
            class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
          >
            <button
              type="button"
              class="flex w-full items-center justify-between px-4 py-3 text-left font-semibold text-gray-800"
              @click="toggleAccordion('config')"
            >
              <span>Configuration</span>
              <span class="text-gray-400">{{
                openAccordion === "config" ? "−" : "+"
              }}</span>
            </button>
            <div
              v-if="openAccordion === 'config'"
              class="border-t border-gray-100"
            >
              <div class="grid grid-cols-2 gap-1 p-4">
                <div>
                  <label class="text-sm font-medium text-gray-700"
                    >Transition alt (ft)</label
                  >
                </div>
                <div>
                  <input
                    class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    type="number"
                    min="0"
                    max="12000"
                    step="1000"
                    v-model.number="transitionAltitude"
                  />
                </div>
                <div>
                  <label class="text-sm font-medium text-gray-700"
                    >Variance samples</label
                  >
                </div>
                <div>
                  <input
                    class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    type="number"
                    min="5"
                    max="100"
                    v-model.number="historySamples"
                    @blur="
                      () => {
                        if (historySamples < 5) historySamples = 5;
                        if (historySamples > 500) historySamples = 500;
                      }
                    "
                  />
                </div>

                <div v-if="isAndroid">
                  <label class="text-sm font-medium text-gray-700"
                    >Decimate EKF samples</label
                  >
                </div>
                <div v-if="isAndroid">
                  <select
                    v-model.number="decimateEKFSamples"
                    class="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                  >
                    <option :value="1">1</option>
                    <option :value="2">2</option>
                    <option :value="3">3</option>
                    <option :value="4">4</option>
                    <option :value="5">5</option>
                    <option :value="10">10</option>
                  </select>
                </div>

                <div class="mt-4 space-y-2 p-4">
                  <label for="pmtiles-url" class="block text-sm font-medium"
                    >Digital Elevation Model:</label
                  >
                  <select
                    v-model="selectedUrl"
                    class="w-full rounded-md border border-gray-300 p-2"
                    @change="updateDemUrl"
                  >
                    <option
                      value="https://download.mapterhorn.com/planet.pmtiles"
                    >
                      Mapterhorn Global
                    </option>
                    <option
                      value="https://static.mah.priv.at/cors/dem/eudem_dem_4258_europe.pmtiles"
                    >
                      Europe 30m
                    </option>
                    <option
                      value="https://static.mah.priv.at/cors/dem/DTM_Austria_10m_v2_by_Sonny.pmtiles"
                    >
                      Austria 10m
                    </option>
                    <option
                      value="https://static.mah.priv.at/cors/dem/DTM_Slovenia_20m_v1_by_Sonny.pmtiles"
                    >
                      Slovenia 20m
                    </option>
                    <option
                      value="https://static.mah.priv.at/cors/dem/DTM_Germany_20m_v3b_by_Sonny.pmtiles"
                    >
                      Germany 20m
                    </option>
                    <option
                      value="https://static.mah.priv.at/cors/dem/DTM_Italy_20m_v2b_by_Sonny.pmtiles"
                    >
                      Italy 20m
                    </option>
                    <option
                      value="https://static.mah.priv.at/cors/dem/DTM_Switzerland_10m_v2_by_Sonny.pmtiles"
                    >
                      Switzerland 10m
                    </option>
                    <option
                      value="https://static.mah.priv.at/cors/dem/DTM_Sweden_20m_v2_by_Sonny.pmtiles"
                    >
                      Sweden 20m
                    </option>
                    <option
                      value="https://static.mah.priv.at/cors/dem/DTM_Croatia_20m_v1_by_Sonny.pmtiles"
                    >
                      Croatia 10m
                    </option>
                    <option
                      value="https://static.mah.priv.at/cors/dem/DTM_Hungary_20m_v1_by_Sonny.pmtiles"
                    >
                      Hungary 20m
                    </option>
                    <option
                      value="https://static.mah.priv.at/cors/dem/DTM_Slovakia_20m_v2_by_Sonny.pmtiles"
                    >
                      Slovakia 20m
                    </option>
                    <option
                      value="https://static.mah.priv.at/cors/dem/DTM_Czechia_20m_v2_by_Sonny.pmtiles"
                    >
                      Czechia 20m
                    </option>
                    <option
                      value="https://static.mah.priv.at/cors/dem/DTM_Poland_20m_v1_by_Sonny.pmtiles"
                    >
                      Poland 20m
                    </option>
                    <option value="custom">Custom URL...</option>
                  </select>
                  <input
                    v-if="selectedUrl === 'custom'"
                    v-model="customUrl"
                    class="w-full rounded-md border border-gray-300 p-2"
                    placeholder="Enter custom PMTiles URL"
                    @input="updateDemUrl"
                  />
                </div>

                <div class="mt-4 p-4">
                  <button
                    class="btn btn-warning w-full text-sm"
                    @click="clearAllPreferences"
                  >
                    Reset preferences to defaults
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section
            class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
          >
            <button
              type="button"
              class="flex w-full items-center justify-between px-4 py-3 text-left font-semibold text-gray-800"
              @click="toggleAccordion('airport-qnh')"
            >
              <span>QNH setting</span>
              <span class="text-gray-400">{{
                openAccordion === "airport-qnh" ? "−" : "+"
              }}</span>
            </button>
            <div
              v-if="openAccordion === 'airport-qnh'"
              class="border-t border-gray-100"
            >
              <div class="grid grid-cols-2 gap-1 p-4">
                <div>
                  <label class="text-sm font-medium text-gray-700">Auto</label>
                </div>
                <div>
                  <input
                    v-model="autoQNHflag"
                    type="checkbox"
                    class="h-4 w-4 rounded border-gray-300 text-sky-600"
                  />
                </div>

                <div>
                  <label
                    class="text-sm font-medium text-gray-700"
                    :class="{ 'opacity-50': autoQNHflag }"
                    >manual QNH (hPa)</label
                  >
                </div>
                <div>
                  <input
                    class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    type="number"
                    min="800"
                    max="1100"
                    step="1"
                    v-model.number="manualQNHvalue"
                    :disabled="autoQNHflag"
                    :class="{ 'opacity-50': autoQNHflag }"
                  />
                </div>
              </div>

              <div
                class="mx-4 mb-4 rounded-lg border border-gray-200 bg-white p-4"
              >
                <div v-if="airportQnhData.length > 0" class="space-y-2">
                  <div
                    v-for="airport in airportQnhData"
                    :key="airport.icao"
                    class="flex items-center justify-between"
                  >
                    <div>
                      <span class="font-semibold">{{ airport.site }}</span>
                      <span class="ml-2 text-xs text-gray-500"
                        >({{ airport.icao }})</span
                      >
                      <span class="ml-2 text-xs text-gray-500"
                        >{{ airport.distance }} km</span
                      >
                      <span
                        v-if="airport.obsTime"
                        class="ml-2 text-xs text-gray-500"
                        >{{ obsAgeMinutes(airport.obsTime) }} min ago</span
                      >
                    </div>
                    <div>
                      <span class="font-mono">QNH: {{ airport.qnh }}</span>
                    </div>
                  </div>
                </div>
                <button
                  class="btn btn-primary mt-4 w-full text-sm"
                  @click="handleUpdateQnh"
                  :disabled="loadingQnh"
                >
                  {{ loadingQnh ? "Updating..." : "Update QNH from Location" }}
                </button>
                <div v-if="qnhError" class="mt-2 text-red-500">
                  {{ qnhError }}
                </div>
              </div>
            </div>
          </section>

          <!-- Airspace data accordion -->
          <section
            class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
          >
            <button
              type="button"
              class="flex w-full items-center justify-between px-4 py-3 text-left font-semibold text-gray-800"
              @click="toggleAccordion('airspace')"
            >
              <span>Airspace Data</span>
              <span class="text-gray-400">{{
                openAccordion === "airspace" ? "−" : "+"
              }}</span>
            </button>
            <div
              v-if="openAccordion === 'airspace'"
              class="space-y-3 border-t border-gray-100 p-3"
            >
              <div v-if="heldCountries.length" class="space-y-1">
                <div
                  class="mb-1 px-1 text-[10px] font-bold tracking-wider text-gray-400 uppercase"
                >
                  Downloaded countries
                </div>
                <div
                  v-for="c in heldCountries"
                  :key="c.country"
                  class="flex items-center justify-between rounded bg-gray-50 px-2 py-1 text-xs"
                >
                  <span class="font-mono font-bold text-gray-700">{{
                    c.country.toUpperCase()
                  }}</span>
                  <span
                    class="ml-2 flex-1 truncate px-2 text-[10px] text-gray-500"
                  >
                    {{ c.layers }} · {{ formatBytes(c.bytes) }} ·
                    {{ c.ageDays }}d old
                  </span>
                  <button
                    type="button"
                    class="shrink-0 rounded px-2 py-0.5 text-[10px] font-bold text-red-600 hover:bg-red-50"
                    @click="removeCountry(c.country)"
                  >
                    delete
                  </button>
                </div>
              </div>
              <div v-else class="px-1 text-xs text-gray-400">
                No countries downloaded — use the download button on the map
              </div>

              <div
                class="flex items-center justify-between border-t border-gray-100 pt-2 text-xs text-gray-600"
              >
                <span>Storage used</span>
                <span class="font-mono">
                  {{ formatBytes(storageBytes)
                  }}<span v-if="quotaBytes" class="text-gray-400">
                    / {{ formatBytes(quotaBytes) }}</span
                  >
                </span>
              </div>

              <div class="flex items-start justify-between gap-2 text-xs">
                <span class="text-gray-600">Eviction protection</span>
                <span
                  v-if="persisted"
                  class="shrink-0 font-semibold text-green-600"
                  >protected</span
                >
                <span v-else class="shrink-0 text-right text-amber-600">
                  not granted
                  <span class="block text-[10px] font-normal text-gray-400">
                    downloads may be cleared under storage pressure
                  </span>
                </span>
              </div>

              <div
                class="flex items-center justify-between gap-3 border-t border-gray-100 pt-2"
              >
                <label class="text-xs text-gray-600">
                  Airspace min zoom
                  <span class="block text-[10px] text-gray-400">
                    hide airspace below this zoom
                  </span>
                </label>
                <input
                  class="w-20 shrink-0 rounded-md border border-gray-300 px-2 py-1 text-sm"
                  type="number"
                  min="1"
                  max="18"
                  step="1"
                  v-model.number="airspaceMinZoom"
                />
              </div>

              <div class="flex items-center justify-between gap-3">
                <label class="text-xs text-gray-600">
                  Airport min zoom
                  <span class="block text-[10px] text-gray-400">
                    hide airport markers below this zoom
                  </span>
                </label>
                <input
                  class="w-20 shrink-0 rounded-md border border-gray-300 px-2 py-1 text-sm"
                  type="number"
                  min="1"
                  max="18"
                  step="1"
                  v-model.number="airportMinZoom"
                />
              </div>

              <button
                type="button"
                class="w-full rounded-lg bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-200 disabled:opacity-50"
                :disabled="refreshing"
                @click="refreshCountries"
              >
                {{ refreshing ? "Checking…" : "Check for updates" }}
              </button>
            </div>
          </section>

          <section
            class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
          >
            <div class="flex items-center justify-between gap-3 px-4 py-3">
              <div class="flex min-w-0 flex-1 items-center gap-3">
                <button
                  type="button"
                  class="min-w-0 flex-1 text-left font-semibold text-gray-800"
                  @click="toggleAccordion('sensors')"
                >
                  <span>Sensors</span>
                </button>
                <div
                  v-if="openAccordion === 'sensors'"
                  class="flex shrink-0 items-center gap-2"
                >
                  <button
                    type="button"
                    class="btn btn-primary text-sm"
                    @click.stop="clearBLEDevices"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    class="btn btn-primary text-sm"
                    @click.stop="restartBLEScan"
                  >
                    Restart
                  </button>
                </div>
              </div>
              <button
                type="button"
                class="shrink-0 text-gray-400"
                @click="toggleAccordion('sensors')"
                aria-label="Toggle sensors section"
              >
                {{ openAccordion === "sensors" ? "−" : "+" }}
              </button>
            </div>
            <div
              v-if="openAccordion === 'sensors'"
              class="border-t border-gray-100 p-4"
            >
              <SensorAssignmentsPanel :show-actions="false" />
            </div>
          </section>

          <section
            class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
          >
            <button
              type="button"
              class="flex w-full items-center justify-between px-4 py-3 text-left font-semibold text-gray-800"
              @click="toggleAccordion('mqtt')"
            >
              <span>MQTT</span>
              <span class="text-gray-400">{{
                openAccordion === "mqtt" ? "−" : "+"
              }}</span>
            </button>
            <div
              v-if="openAccordion === 'mqtt'"
              class="border-t border-gray-100 p-4"
            >
              <ScannerView />
            </div>
          </section>

          <!-- Topics accordion -->
          <section
            class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
            :class="{ 'pointer-events-none opacity-50': !mqttIsConnected }"
          >
            <button
              type="button"
              class="flex w-full items-center justify-between px-4 py-3 text-left font-semibold text-gray-800"
              @click="mqttIsConnected && toggleAccordion('topics')"
            >
              <span class="flex items-center gap-2">
                Topics
                <span
                  v-if="!mqttIsConnected"
                  class="text-[10px] font-normal text-gray-400"
                  >(not connected)</span
                >
              </span>
              <span class="text-gray-400">{{
                openAccordion === "topics" ? "−" : "+"
              }}</span>
            </button>
            <div
              v-if="openAccordion === 'topics'"
              class="space-y-3 border-t border-gray-100 p-3"
            >
              <!-- Topic list -->
              <div v-if="topicCounts.length > 0" class="space-y-1">
                <div
                  class="mb-1 px-1 text-[10px] font-bold tracking-wider text-gray-400 uppercase"
                >
                  Received topics
                </div>
                <div
                  v-for="t in topicCounts"
                  :key="t.topic"
                  class="flex items-center justify-between rounded bg-gray-50 px-2 py-1 font-mono text-xs"
                >
                  <span class="truncate text-gray-700">{{ t.topic }}</span>
                  <span
                    class="bg-primary/10 text-primary ml-2 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold"
                    >{{ t.count }}</span
                  >
                </div>
              </div>
              <div v-else class="px-1 text-xs text-gray-400">
                No messages yet
              </div>

              <!-- Compact publish -->
              <div class="rounded-lg border border-gray-100 bg-white p-2">
                <div
                  class="mb-2 px-1 text-[10px] font-bold tracking-wider text-gray-400 uppercase"
                >
                  Publish
                </div>
                <div class="flex items-center gap-1.5">
                  <input
                    v-model="publishTopic"
                    placeholder="topic"
                    class="focus:ring-primary min-w-0 flex-1 rounded border border-gray-200 px-2 py-1.5 font-mono text-xs outline-none focus:ring-1"
                  />
                  <input
                    v-model="publishPayload"
                    placeholder="payload"
                    class="focus:ring-primary min-w-0 flex-1 rounded border border-gray-200 px-2 py-1.5 font-mono text-xs outline-none focus:ring-1"
                  />
                  <button
                    @click="mqttPublish"
                    class="btn btn-success shrink-0 px-3 py-1.5 text-xs"
                  >
                    →
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section
            class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
          >
            <button
              type="button"
              class="flex w-full items-center justify-between px-4 py-3 text-left font-semibold text-gray-800"
              @click="toggleAccordion('debug')"
            >
              <span>Debug</span>
              <span class="text-gray-400">{{
                openAccordion === "debug" ? "−" : "+"
              }}</span>
            </button>
            <div
              v-if="openAccordion === 'debug'"
              class="border-t border-gray-100 p-4"
            >
              <DebugEkf />
            </div>
          </section>

          <section
            class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
          >
            <button
              type="button"
              class="flex w-full items-center justify-between px-4 py-3 text-left font-semibold text-gray-800"
              @click="toggleAccordion('build-info')"
            >
              <span>Build Information</span>
              <span class="text-gray-400">{{
                openAccordion === "build-info" ? "−" : "+"
              }}</span>
            </button>
            <div
              v-if="openAccordion === 'build-info'"
              class="border-t border-gray-100"
            >
              <div class="space-y-2 p-4">
                <div class="grid grid-cols-2 gap-2 text-sm">
                  <div class="font-medium">App Version:</div>
                  <div class="font-mono">{{ appVersion }}</div>

                  <template v-if="gitTag">
                    <div class="font-medium">Git Tag:</div>
                    <div class="font-mono">{{ gitTag }}</div>
                  </template>

                  <div class="font-medium">Git SHA:</div>
                  <div class="font-mono text-xs">
                    <a
                      :href="`https://github.com/mhaberler/Montgolfiere/commit/${gitSha}`"
                      target="_blank"
                      class="text-blue-600 underline hover:text-blue-800"
                    >
                      {{ gitSha }}
                    </a>
                  </div>

                  <div class="font-medium">Git Branch:</div>
                  <div class="font-mono">{{ gitBranch }}</div>

                  <div class="font-medium">Build Date:</div>
                  <div class="font-mono text-xs">{{ buildDate }}</div>
                </div>
              </div>
            </div>
          </section>

          <div
            v-if="false"
            class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
          >
            <div class="mb-3 text-base font-semibold text-gray-800">
              MQTT Broker Settings
            </div>
            <div class="config-grid">
              <div class="config-item">
                <label class="text-sm font-medium text-gray-700"
                  >Broker URL</label
                >
                <input
                  v-model="mqttBrokerUrl"
                  class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div class="config-item">
                <label class="text-sm font-medium text-gray-700">User</label>
                <input
                  v-model="mqttUser"
                  class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div class="config-item">
                <label class="text-sm font-medium text-gray-700"
                  >Password</label
                >
                <input
                  type="password"
                  v-model="mqttPassword"
                  class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div class="config-item">
                <label class="text-sm font-medium text-gray-700"
                  >Connection Status</label
                >
                <div>{{ mqttStatusMsg }}</div>
              </div>
              <div class="config-item">
                <button
                  class="btn btn-primary w-full text-sm"
                  @click="checkMqttConnection"
                >
                  Check Connection
                </button>
              </div>
            </div>
          </div>
        </div>
      </AppPageContent>
    </main>
  </div>
</template>

<script setup lang="ts">
import { watch, computed, ref, onMounted } from "vue";
import AppPageContent from "@/components/layout/AppPageContent.vue";
import { useMqttConnection } from "@/composables/useMqttConnection";
import { Preferences } from "@capacitor/preferences";
import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import { clearBLEDevices, restartBLEScan } from "@/sensors/blesensors";

import DebugEkf from "@/components/DebugEkf.vue";
import SensorAssignmentsPanel from "@/components/settings/SensorAssignmentsPanel.vue";
import ScannerView from "@/components/ScannerView.vue";
import { useAppLifecycle } from "@/composables/useAppLifecycle";
import {
  airportQnhData,
  updateQnhFromLocation,
  obsAgeMinutes,
} from "@/process/qnh";
import {
  mqttBrokerUrl,
  mqttUser,
  mqttPassword,
  mqttStatusMsg,
} from "@/utils/mqtt";
import { initializeMqtt } from "@/utils/mqttService";
import {
  decimateEKFSamples,
  transitionAltitude,
  historySamples,
  showDebugInfo,
  manualQNHvalue,
  autoQNHflag,
  airspaceMinZoom,
  airportMinZoom,
} from "@/composables/useAppState";
import { selectedDemUrl } from "@/composables/useDemUrl";
import {
  requestPersistentStorage,
  storagePersisted,
  storageQuota,
  storageUsage,
} from "@/composables/airspace/airspaceCache";
import {
  deleteCountry,
  listCountries,
  revalidateHeld,
} from "@/composables/airspace/useCountryData";

// Track which accordion is open
const openAccordion = ref("");
watch(openAccordion, (val) => {
  showDebugInfo.value = val === "debug";
});

const toggleAccordion = (value: string) => {
  openAccordion.value = openAccordion.value === value ? "" : value;
};

const isAndroid = computed(() => Capacitor.getPlatform() === "android");

// --- Airspace data ---
interface HeldCountry {
  country: string;
  layers: string;
  bytes: number;
  ageDays: number;
}

const heldCountries = ref<HeldCountry[]>([]);
const storageBytes = ref(0);
const quotaBytes = ref(0);
const persisted = storagePersisted;
const refreshing = ref(false);

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Group the per-layer store rows into one row per country for display. */
async function loadHeldCountries(): Promise<void> {
  const entries = await listCountries();
  const byCountry = new Map<string, HeldCountry>();
  for (const entry of entries) {
    const existing = byCountry.get(entry.country);
    const age = Math.floor((Date.now() - entry.fetchedAt) / 86_400_000);
    if (existing) {
      existing.layers += `+${entry.layer}`;
      existing.bytes += entry.sizeBytes;
      existing.ageDays = Math.max(existing.ageDays, age);
    } else {
      byCountry.set(entry.country, {
        country: entry.country,
        layers: entry.layer,
        bytes: entry.sizeBytes,
        ageDays: age,
      });
    }
  }
  heldCountries.value = [...byCountry.values()].sort((a, b) =>
    a.country.localeCompare(b.country),
  );
  const usage = await storageUsage();
  storageBytes.value = usage.countries + usage.tiles;
  quotaBytes.value = (await storageQuota())?.quota ?? 0;
  // Opening this panel is engagement; browsers that refused at startup may
  // grant it now.
  if (!persisted.value) {
    await requestPersistentStorage();
  }
}

async function removeCountry(country: string): Promise<void> {
  await deleteCountry(country);
  await loadHeldCountries();
}

async function refreshCountries(): Promise<void> {
  refreshing.value = true;
  try {
    await revalidateHeld();
    await loadHeldCountries();
  } finally {
    refreshing.value = false;
  }
}

watch(openAccordion, (value) => {
  if (value === "airspace") {
    void loadHeldCountries();
  }
});

// Build information constants
const gitSha = __GIT_COMMIT_HASH__ || "N/A";
const gitBranch = __GIT_BRANCH_NAME__ || "N/A";
const gitTag = __GIT_TAG__ || "";
const buildDate = __VITE_BUILD_DATE__ || "N/A";
const appVersion = __APP_VERSION__ || "N/A";

const clearAllPreferences = async () => {
  await Preferences.clear();
  console.log("All preferences cleared.");
};

interface MqttInitOptions {
  brokerUrl: string;
  topics: string[];
  onMessageCallback: (topic: string, message: string | Buffer) => void;
  onStatusChange: (status: string) => void;
}

const checkMqttConnection = async (): Promise<void> => {
  console.log(`------------fooo`);
  // await initializeMqtt({
  //   brokerUrl: "wss://test.mosquitto.org:8081/mqtt",
  //   // mqttBrokerUrl.value,
  //   topics: ["location/updates", "barometer/readings", "ble/advertisements"],
  //   onMessageCallback: (topic: string, message: string | Buffer): void => {
  //     const data: unknown = JSON.parse(message.toString());
  //     // Process location, barometer, or BLE data here
  //     console.log(`Processed data from ${topic}:`, data);
  //   },
  //   onStatusChange: (status: string): void => {
  //     console.log(`MQTT status updated: ${status}`);
  //     // Update UI or app state based on status, e.g., show connection indicator
  //   },
  // } as MqttInitOptions);
};

// const toggleDebugInfo = () => {
//   showDebugInfo.value = !showDebugInfo.value;
// };

// PMTiles URL management
const selectedUrl = selectedDemUrl;
const customUrl = ref("");

const updateDemUrl = () => {
  if (selectedUrl.value === "custom") {
    if (customUrl.value.trim()) {
      selectedUrl.value = customUrl.value.trim();
    }
  }
  // selectedUrl.value is automatically updated when dropdown changes
  // The watcher in location.ts will handle the DEM loading
};

// // Get sensor source options based on platform
// const sensorSourceOptions = computed(() => {
//   const options = [
//     { value: 'simulated', label: 'Simulated' },
//     // { value: 'mqtt', label: 'MQTT' },
//     // { value: 'logfile', label: 'Log file' }
//   ];

//   // Only add hardware option on native platforms
//   if (isNativePlatform.value) {
//     options.unshift({ value: 'native', label: 'Hardware' });
//   }

//   return options;
// });

// MQTT Topics section
const {
  isConnected,
  topicCounts: rawTopicCounts,
  publish: mqttPublishFn,
} = useMqttConnection();
const mqttIsConnected = isConnected;

const topicCounts = computed(() =>
  Array.from(rawTopicCounts.value.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([topic, count]) => ({ topic, count })),
);

const publishTopic = ref("test/topic");
const publishPayload = ref("");

const mqttPublish = async () => {
  if (!publishTopic.value || !mqttIsConnected.value) return;
  try {
    await mqttPublishFn(publishTopic.value, publishPayload.value);
  } catch (_) {
    // error shown in composable
  }
};

// QNH update state
const loadingQnh = ref(false);
const qnhError = ref("");

const handleUpdateQnh = async () => {
  loadingQnh.value = true;
  qnhError.value = "";
  try {
    await updateQnhFromLocation();
  } catch (err) {
    let msg = "Failed to update QNH.";
    if (err && typeof err === "object") {
      if ("message" in err && typeof (err as any).message === "string") {
        msg = (err as any).message;
      } else {
        msg = JSON.stringify(err);
      }
    } else if (typeof err === "string") {
      msg = err;
    }
    qnhError.value = msg;
  } finally {
    loadingQnh.value = false;
  }
};

onMounted(() => {
  // Optionally trigger initial QNH update on mount
  if (airportQnhData.value.length === 0) {
    handleUpdateQnh();
  }
});

// Blur focused element when page hides (accessibility)
const { isActive } = useAppLifecycle();
watch(isActive, (active) => {
  if (!active) {
    (document.activeElement as HTMLElement)?.blur();
  }
});
</script>

<style scoped>
/* all tailwind */
</style>
