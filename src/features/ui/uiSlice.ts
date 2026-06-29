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
}

const initialState: UiState = {
  selectedBranchId: loadBranch(),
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
  },
});

export const { branchSelected } = uiSlice.actions;
export default uiSlice.reducer;
