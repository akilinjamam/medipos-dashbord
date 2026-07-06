import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

const BRANCH_KEY = 'medipos.selectedBranchId';

/** Read the persisted branch selection (empty string = "all branches"). */
function loadBranch(): string {
  try {
    return localStorage.getItem(BRANCH_KEY) ?? '';
  } catch {
    return '';
  }
}

interface UiState {
  /** Globally selected branch id; '' means all branches. */
  selectedBranchId: string;
  /** Set when the API 503s with MAINTENANCE_MODE — replaces the whole app. */
  maintenanceActive: boolean;
  maintenanceMessage?: string;
}

const initialState: UiState = {
  selectedBranchId: loadBranch(),
  maintenanceActive: false,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    branchSelected(state, action: PayloadAction<string>) {
      state.selectedBranchId = action.payload;
      try {
        if (action.payload) localStorage.setItem(BRANCH_KEY, action.payload);
        else localStorage.removeItem(BRANCH_KEY);
      } catch {
        /* ignore storage failures (private mode etc.) */
      }
    },
    maintenanceStarted(state, action: PayloadAction<string | undefined>) {
      state.maintenanceActive = true;
      state.maintenanceMessage = action.payload;
    },
    maintenanceEnded(state) {
      state.maintenanceActive = false;
      state.maintenanceMessage = undefined;
    },
  },
});

export const { branchSelected, maintenanceStarted, maintenanceEnded } = uiSlice.actions;
export default uiSlice.reducer;
