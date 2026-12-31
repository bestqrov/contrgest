import BackgroundGeolocation, {
  Location,
} from 'react-native-background-geolocation';
import { api } from './api.service';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BATCH_SIZE = 20;
const BATCH_KEY = '@gps_batch';
const MAX_PER_REQUEST = 500; // API limit
const MAX_STORED = 10_000; // Android cannot read back a stored value over about 2 MB

class GpsService {
  private configured = false;
  private queue: Promise<void> = Promise.resolve();

  async configure(): Promise<void> {
    if (this.configured) return;
    this.configured = true;

    await BackgroundGeolocation.ready({
      // Geolocation config
      desiredAccuracy: BackgroundGeolocation.DESIRED_ACCURACY_HIGH,
      distanceFilter: 50, // meters — update every 50m movement
      stopTimeout: 5,

      // Android config
      foregroundService: true,
      notification: {
        title: 'FieldOps',
        text: 'Localisation active',
        channelName: 'fieldops-gps',
      },

      // Battery efficiency
      locationUpdateInterval: 30_000, // 30s when stationary
      fastestLocationUpdateInterval: 15_000,

      // Prevent background kill
      stopOnTerminate: false,
      startOnBoot: true,
      enableHeadless: true,

      // Debug
      debug: false,
      logLevel: BackgroundGeolocation.LOG_LEVEL_WARNING,
    });

    BackgroundGeolocation.onLocation((location) => {
      void this.enqueuePoint(location);
    });

    BackgroundGeolocation.onMotionChange((event) => {
      // Adjust accuracy on motion state change
    });
  }

  async start(): Promise<void> {
    await BackgroundGeolocation.start();
  }

  async stop(): Promise<void> {
    await BackgroundGeolocation.stop();
    await this.flush();
  }

  // One storage operation at a time, otherwise two points arriving together overwrite each other
  private runExclusive(task: () => Promise<void>): Promise<void> {
    this.queue = this.queue.then(task).catch((err) => console.warn('GPS queue error:', err));
    return this.queue;
  }

  private enqueuePoint(location: Location): Promise<void> {
    return this.runExclusive(async () => {
      const batch = await this.readBatch();

      batch.push({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        // The API rejects null
        accuracy: location.coords.accuracy ?? undefined,
        altitude: location.coords.altitude ?? undefined,
        speed: location.coords.speed ?? undefined,
        heading: location.coords.heading ?? undefined,
        timestamp: new Date(location.timestamp).toISOString(),
      });

      // Saved before sending, so nothing is lost without a connection
      await this.saveBatch(batch.slice(-MAX_STORED));

      if (batch.length >= BATCH_SIZE) await this.sendStored();
    });
  }

  flush(): Promise<void> {
    return this.runExclusive(() => this.sendStored());
  }

  private async sendStored(): Promise<void> {
    let batch = await this.readBatch();

    while (batch.length > 0) {
      try {
        await api.post('/gps/track', batch.slice(0, MAX_PER_REQUEST));
      } catch {
        return; // Points stay stored for the next attempt
      }
      batch = batch.slice(MAX_PER_REQUEST);
      await this.saveBatch(batch);
    }
  }

  private async readBatch(): Promise<unknown[]> {
    const raw = await AsyncStorage.getItem(BATCH_KEY);
    return raw ? JSON.parse(raw) : [];
  }

  private saveBatch(batch: unknown[]): Promise<void> {
    return AsyncStorage.setItem(BATCH_KEY, JSON.stringify(batch));
  }
}

export const gpsService = new GpsService();
