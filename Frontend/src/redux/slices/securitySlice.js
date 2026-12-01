import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { deleteData, getData } from "../../utils/api";
const load = (name, url) =>
  createAsyncThunk(`security/${name}`, async (_, { rejectWithValue }) => {
    try {
      return (await getData(url)).data;
    } catch (e) {
      return rejectWithValue(
        e.response?.data?.message || "Không thể tải dữ liệu bảo mật",
      );
    }
  });
export const fetchDevices = load("devices", "/devices");
export const fetchAllDevices = load("allDevices", "/devices/all");
export const fetchAuditLogs = load("logs", "/audit-logs");
export const fetchSecurityLevels = load("levels", "/security-levels");
export const logoutDevice = createAsyncThunk(
  "security/logoutDevice",
  async (id, { rejectWithValue }) => {
    try {
      await deleteData(`/devices/${id}`);
      return id;
    } catch (e) {
      return rejectWithValue(
        e.response?.data?.message || "Không thể đăng xuất thiết bị",
      );
    }
  },
);
export const forceLogoutDevice = createAsyncThunk(
  "security/forceLogoutDevice",
  async (id, { rejectWithValue }) => {
    try {
      await deleteData(`/devices/${id}/force`);
      return id;
    } catch (e) {
      return rejectWithValue(
        e.response?.data?.message || "Không thể đăng xuất phiên này",
      );
    }
  },
);
const slice = createSlice({
  name: "security",
  initialState: {
    devices: [],
    allDevices: [],
    auditLogs: [],
    levels: [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (b) => {
    for (const [t, key] of [
      [fetchDevices, "devices"],
      [fetchAllDevices, "allDevices"],
      [fetchAuditLogs, "auditLogs"],
      [fetchSecurityLevels, "levels"],
    ])
      b.addCase(t.pending, (s) => {
        s.loading = true;
      })
        .addCase(t.fulfilled, (s, a) => {
          s.loading = false;
          s[key] = a.payload?.items || a.payload || [];
        })
        .addCase(t.rejected, (s, a) => {
          s.loading = false;
          s.error = a.payload;
        });
    b.addCase(logoutDevice.fulfilled, (s, a) => {
      s.devices = s.devices.filter((x) => x.id !== a.payload);
    });
    b.addCase(forceLogoutDevice.fulfilled, (s, a) => {
      s.allDevices = s.allDevices.map((x) =>
        x.id === a.payload ? { ...x, revoked_at: new Date().toISOString() } : x,
      );
    });
  },
});
export default slice.reducer;
