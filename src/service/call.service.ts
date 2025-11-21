import { api } from "./api";

export const callAPI = {
  initiateCall: (data: { recipientId: string; type: 'audio' | 'video' }) =>
    api.post('/calls/initiate', data),
  acceptCall: (callId: string) => api.put(`/calls/${callId}/accept`),
  rejectCall: (callId: string) => api.put(`/calls/${callId}/reject`),
  endCall: (callId: string) => api.put(`/calls/${callId}/end`),
};