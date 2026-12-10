import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import type { User } from "@/types/user";

export interface UserState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: UserState = {
  user: null,
  isLoading: false,
  error: null,
};

export const fetchUser = createAsyncThunk(
  "user/fetch",
  async (_: void, { rejectWithValue }) => {
    const response = await fetch("/api/me");
    if (!response.ok) return rejectWithValue("Could not load the current user");
    return (await response.json()) as User;
  },
  {
    condition: (_, { getState }) => {
      const { user } = getState() as { user: UserState };
      return !user.user && !user.isLoading;
    },
  },
);

export const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUser: (state, action: { payload: User | null }) => {
      state.user = action.payload;
    },
    clearUser: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
      })
      .addCase(fetchUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error =
          (action.payload as string) ?? "Could not load the current user";
      });
  },
});

export const { setUser, clearUser } = userSlice.actions;

export default userSlice.reducer;
