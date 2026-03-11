declare global {
  interface Navigator {
    bluetooth?: Bluetooth;
  }

  interface Bluetooth {
    requestDevice(options: BluetoothRequestDeviceOptions): Promise<BluetoothDevice>;
  }

  interface BluetoothRequestDeviceOptions {
    acceptAllDevices?: boolean;
    optionalServices?: string[];
  }

  interface BluetoothDevice {
    gatt?: BluetoothRemoteGATTServer;
  }

  interface BluetoothRemoteGATTServer {
    connect(): Promise<BluetoothRemoteGATTServer>;
    getPrimaryService(service: string): Promise<BluetoothRemoteGATTService>;
  }

  interface BluetoothRemoteGATTService {
    getCharacteristic(characteristic: string): Promise<BluetoothRemoteGATTCharacteristic>;
  }

  interface BluetoothRemoteGATTCharacteristic {
    writeValue(value: BufferSource): Promise<void>;
  }
}

export type Location = {
  latitude: number;
  longitude: number;
  accuracy?: number;
};

/**
 * Placeholder function for sending location over a Bluetooth mesh network.
 * In a real mesh implementation, you would discover/connect to nearby devices
 * and broadcast the location to them.
 */
export async function sendLocationOverMesh(location: Location): Promise<void> {
  if (!navigator.bluetooth) {
    throw new Error("Web Bluetooth is not supported by this browser.");
  }

  // This is a simplified example; a real mesh would use a specific service/characteristic
  // shared across devices. The Web Bluetooth API does not currently provide a true mesh
  // abstraction, so you would need a custom protocol over GATT.
  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: ["battery_service"],
  });

  const server = await device.gatt?.connect();
  if (!server) {
    throw new Error("Failed to connect to Bluetooth device.");
  }

  // NOTE: This is a placeholder: we don't have a real characteristic to write to.
  // A real implementation should use a known service/characteristic UUID.
  const service = await server.getPrimaryService("battery_service");
  const characteristic = await service.getCharacteristic("battery_level");

  const payload = JSON.stringify(location);
  const encoder = new TextEncoder();
  await characteristic.writeValue(encoder.encode(payload));
}

/**
 * Mock helper for testing when no mesh network is available.
 * It simply logs the location to the console.
 */
export async function mockSendLocationOverMesh(location: Location): Promise<void> {
  console.log("[Mock mesh] Sending location:", location);
  await new Promise((resolve) => setTimeout(resolve, 750));
}
