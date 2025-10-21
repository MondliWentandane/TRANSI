import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Location } from '@/types/ride';

interface RideRequest {
  id: string;
  passengerId: string;
  passengerName: string;
  pickupLocation: Location;
  destination: Location;
  fare: number;
  distance: number;
  requestedAt: string;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
  isOnRoute: boolean; // Whether this pickup is on driver's planned route
}

interface RideRequestsState {
  requests: RideRequest[];
  filteredRequests: RideRequest[];
  isLoading: boolean;
}

const initialState: RideRequestsState = {
  requests: [],
  filteredRequests: [],
  isLoading: false,
};

const rideRequestsSlice = createSlice({
  name: 'rideRequests',
  initialState,
  reducers: {
    setRideRequests: (state, action: PayloadAction<RideRequest[]>) => {
      state.requests = action.payload;
      state.filteredRequests = action.payload;
    },
    addRideRequest: (state, action: PayloadAction<RideRequest>) => {
      state.requests.unshift(action.payload);
      state.filteredRequests.unshift(action.payload);
    },
    updateRequestStatus: (state, action: PayloadAction<{ requestId: string; status: RideRequest['status'] }>) => {
      const request = state.requests.find(req => req.id === action.payload.requestId);
      if (request) {
        request.status = action.payload.status;
      }
      const filteredRequest = state.filteredRequests.find(req => req.id === action.payload.requestId);
      if (filteredRequest) {
        filteredRequest.status = action.payload.status;
      }
    },
    filterRequestsByRoute: (state, action: PayloadAction<boolean>) => {
      if (action.payload) {
        state.filteredRequests = state.requests.filter(req => req.isOnRoute);
      } else {
        state.filteredRequests = state.requests;
      }
    },
    removeExpiredRequests: (state) => {
      const now = new Date();
      state.requests = state.requests.filter(req => {
        const requestTime = new Date(req.requestedAt);
        const minutesDiff = (now.getTime() - requestTime.getTime()) / (1000 * 60);
        return minutesDiff < 10; // Remove requests older than 10 minutes
      });
      state.filteredRequests = state.filteredRequests.filter(req => {
        const requestTime = new Date(req.requestedAt);
        const minutesDiff = (now.getTime() - requestTime.getTime()) / (1000 * 60);
        return minutesDiff < 10;
      });
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    clearRequests: (state) => {
      state.requests = [];
      state.filteredRequests = [];
    },
  },
});

export const {
  setRideRequests,
  addRideRequest,
  updateRequestStatus,
  filterRequestsByRoute,
  removeExpiredRequests,
  setLoading,
  clearRequests,
} = rideRequestsSlice.actions;

export default rideRequestsSlice.reducer;