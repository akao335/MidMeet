# P3 Documentation

**Nandhana Kamalabaskaran — Team 3, MidMeet**

## 1. Executive Summary

### What we built, in two sentences

MidMeet is a web-based application designed to help two users find a fair and convenient meeting location based on their starting addresses and preferred place category.

The system is designed to compare the driving distances and travel times to candidate locations and rank them according to the difference between the participants' estimated journeys.

### What works end to end today

Users can enter two starting addresses, select a place category, and choose whether fairness is measured in driving miles or minutes. The system retrieves and ranks meeting locations while displaying both participants' estimated driving distances, travel times, and fairness gaps.

Users can also view locations on a map and access external directions links. All 49 automated tests passed, and 19 out of 20 live searches were completed within five seconds.

### What does not work, or was not built

The system does not support more than two participants, alternative transportation modes, or the share-message feature. Switching between miles and minutes requires a new search instead of reordering the existing results.

Fairness testing showed that 17 out of 20 address pairs met the fairness threshold, falling short of the required 18 out of 20. Search performance, address privacy, and usability require further verification against the original quality requirements.

### The single most important thing we learned

The most important thing we learned from developing MidMeet was that a well-defined architecture and clear requirements must be supported by implementation, testing, and verifiable evidence.

Switching from Google Maps to OpenStreetMap also taught us the importance of identifying technical limitations early in the development process.

## 2.1 Delivered Scope

| Req ID | Requirement, in one line | Delivered? (Yes / Partly / No) |
|---|---|---|
| FR-01 | The system shall accept a start location from each participant entered as an address. | Yes |
| FR-02 | The system shall display an error message beside an invalid address field while preserving the previously entered data. | Yes |
| FR-03 | The system shall let the user choose whether the fairness gap is measured in miles or minutes, defaulting to driving minutes. | Yes |
| FR-04 | The system shall present between 3 and 10 real, named places with street addresses as candidate meeting spots. | Yes |
| FR-05 | The system shall let the user filter candidate places by category. | Yes |
| FR-06 | The system shall display, for every candidate place, both participants' driving miles, driving minutes, and the fairness gap in the user's chosen measure. | Yes |
| FR-07 | The system shall display both start locations and all candidate places on a map. | Yes |
| FR-08 | The system shall display a message when no candidate meeting places are found. | Yes |
| FR-09 | The system shall provide a link from a selected place to an external directions app (COULD). | Yes |
| QR-01 | 95% of searches shall return results within 5 seconds, measured over 100 test searches on a normal mobile connection. | Partly — 19/20 searches met the five-second target; the full 100-search evaluation is incomplete. |
| QR-02 | Zero entered addresses shall be retained after the session ends, verified by inspecting stored data after 10 completed sessions. | Partly — Privacy measures are implemented, but the required 10-session verification is not documented. |
| QR-03 | At least 4 of 5 first-time testers shall complete a search, from entering two addresses to choosing a place, within 2 minutes without help. | No — The required five-person usability evaluation has not been verified. |
| QR-04 | For at least 18 of 20 predefined test address pairs, the top-ranked place's fairness gap shall be no more than 20% of the longer participant's driving time. | Partly — 17/20 address pairs met the threshold instead of the required 18/20. |

## 6. Limitations, Risks, and What We Would Do Next

| Limitation | Risk it creates | First thing we would do next |
|---|---|---|
| Dependence on third-party location services. | Service outages, API rate limits or incomplete location data could prevent users from receiving accurate and reliable meeting place recommendations. | Evaluate the reliability of the external services and improve error handling when location data is unavailable. |
| Search performance has been partially verified against QR-01. In testing, 19 out of 20 searches were completed within five seconds, meeting the 95% target for the smaller sample. | Some users may experience longer waiting times, and the current sample size is not sufficient to fully verify the requirement. | Complete the remaining performance testing to determine whether the system consistently meets the five-second response time requirement across 100 searches. |
| Address privacy has not been fully verified against QR-02. | Users' starting addresses could unintentionally remain in browser or server storage after a session ends. | Check browser and server storage after 10 completed search sessions to ensure that users' addresses are not retained. |
| Fairness accuracy did not meet QR-04. Only 17 out of 20 address pairs met the fairness threshold, compared to the required 18 out of 20. | Recommended meeting places may require one participant to travel farther or longer than the other. | Review the three address pairs that did not meet the fairness threshold and improve the search and ranking process to produce fairer recommendations. |
| The system is limited to two participants and driving as the only transportation mode. | Users planning group meetings or traveling by public transportation cannot fully use the system for their needs. | Expand the system to support more than two participants and additional transportation options. |
