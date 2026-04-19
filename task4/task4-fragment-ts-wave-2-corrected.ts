type Device = {
  id: number;
  hostname: string;
};

type Config = {
  id: number;
  deviceId: number;
  version: number;
  content: string;
};

let currentDevice: Device | null = null;
let abortController: AbortController | null = null;

async function fetchConfigs(
  deviceId: number,
  signal?: AbortSignal,
): Promise<Config[]> {
  const res = await fetch(`/api/configs?device_id=${deviceId}`, { signal });

  if (!res.ok) {
    throw new Error(`Failed to fetch configs: ${res.status}`);
  }

  return await res.json();
}

async function markConfigApplied(id: number) {
  const res = await fetch(`/api/configs/${id}/apply`, { method: "POST" });

  if (!res.ok) {
    throw new Error(`Failed to apply config ${id}`);
  }
}

export async function loadDeviceConfigs(device: Device) {
  currentDevice = device;

  // отменяем предыдущий запрос
  abortController?.abort();
  abortController = new AbortController();

  // обработка ошибок
  try {
    const list = await fetchConfigs(device.id, abortController.signal);

    // защита от race condition
    if (currentDevice?.id !== device.id) {
      return;
    }

    const container = document.getElementById("configs");
    if (!container) return;

    container.innerHTML = "";

    for (const c of list) {
      const el = document.createElement("div");
      el.innerText = `v${c.version}: ${c.content}`;

      // обработка ошибок
      el.onclick = async () => {
        try {
          await markConfigApplied(c.id);
          alert(`Applied ${c.id}`);
        } catch (err) {
          console.error(err);
          alert("Failed to apply config");
        }
      };

      container.appendChild(el);
    }
  } catch (err: any) {
    if (err.name === "AbortError") return;

    console.error(err);
    alert("Failed to load configs");
  }
}

document.querySelectorAll(".device-item").forEach((node) => {
  const el = node as HTMLDivElement;

  // проверка на NaN
  const id = Number(el.dataset.id);
  if (Number.isNaN(id)) return;

  const hostname = el.dataset.hostname || "";

  el.onclick = () => {
    loadDeviceConfigs({ id, hostname });
  };
});
