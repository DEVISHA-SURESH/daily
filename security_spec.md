# Firestore Security Specifications for Daily Routine Tracker

## 1. Data Invariants
- Each user's data (UserProfile, DailyLogs, Goals, and CalendarEvents) is strictly private and can only be accessed or modified by its owner (authenticated user matching `{userId}`).
- A DailyLog must have a date key under the format `YYYY-MM-DD`.
- Timestamp field `updatedAt` must match the server's time precisely on creation or update.
- Water intake must be zero or a positive number up to 10,000 ml.

## 2. The "Dirty Dozen" Payloads (Denial Scenarios)
1. User A tries to view User B's logs: Rejected (IsOwner invariant).
2. User A tries to modify User B's profile: Rejected.
3. User creates a log with a false `userId`: Rejected.
4. User tries to submit negative water intake: Rejected.
5. User tries to write a log with a future spoofed client-side `updatedAt` instead of server timestamp: Rejected.
6. User A tries to create a calendar event for User B: Rejected.
7. User tries to delete User B's goal setting: Rejected.
8. User tries to flood the daily log with unapproved key names (Ghost Fields): Rejected.
9. User tries to inject a 10MB string into event title/description: Rejected.
10. Unauthenticated user attempts to read any daily logs: Rejected.
11. User attempts to modify `createdAt` or `userId` in log after creation: Rejected.
12. User attempts to inject a malicious non-standard document key layout: Rejected.
