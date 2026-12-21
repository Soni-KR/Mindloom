# Mindloom volunteer pilot · ML-P1-2.1

**One visit · 15–20 minutes · 18+ · English, French or Arabic**

Use this kit to check usability and short-term prediction quality. No volunteer responses are included. Use this version for the whole pilot. Keep synthetic demonstrations and dry runs out of the real batch.

## Run the study

1. Extract the complete pilot ZIP on a private computer with Node.js 24 installed. Windows users can double-click **Start Mindloom.cmd**. On macOS or Linux, open a terminal in this folder and run `node serve.mjs`. Keep the terminal open.
2. Open [the volunteer page](http://127.0.0.1:5217/?study=1). The server accepts local connections only and needs no package downloads. The local address only works on the machine running the kit. Use the separate web ZIP on an HTTPS host for remote volunteers. A remote invitation must use that host’s URL followed by `/?study=1`.
3. For development from the GitHub repository, use `npm ci` and `npm run dev` in the root. Use the same two paths with http://localhost:5198.
4. Before recruiting, confirm the team contact, private file transfer method and person responsible for deleting files. Check any applicable institutional process. The participant page promises deletion of team-held individual records within 30 days. Assign this responsibility before use. The review tool cannot delete files outside the app.
5. Use [the script](FACILITATOR.md) with a colleague for a dry run. Try withdrawal first. Complete a second run, check the file in [Pilot review](http://127.0.0.1:5217/?review=1), then discard the rehearsal file. Use a fresh private browser window per volunteer.
6. Stop the server with Ctrl+C when done. Clear the browser’s site data on a shared device and check Downloads for leftover files. Do not place volunteer data in this kit, a synced folder, GitHub, Devpost, a public website or an AI chat.

## Files

- [Invitation text](INVITATIONS.md) in three languages. Replace the bracketed details before use.
- [Facilitator script and handling checklist](FACILITATOR.md).
- [Analysis plan and data dictionary](ANALYSIS.md).
- [Session log](sessions.csv) for aggregate counts and [observation sheet](observations.csv) for task outcomes without identities.
- [Results template](REPORT.md). Complete it after the pilot. Do not report rehearsal results as human data.

The downloadable file is coded, not guaranteed anonymous. Grouped summaries from very small samples can still reveal a person’s answers. Review the summary before sharing any figures.
