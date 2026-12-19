# Test results

Baseline mvn -B verify -Dit.test=InfrastructureIT: PASS, 7 unit and 18 integration tests, no failures/errors/skips, 47.255s. First seating regression run: PASS, 7 unit and 19 integration tests (InfrastructureIT + SessionSecurityIT), 1:04. Final batch1 run with payment eligibility test and PhaseTwoIT is running; inspect evidence/batch1-final.log before assigning results. Original PoCs NOT RUN. Both full Maven profiles NOT RUN. Frontend tests/build/audit NOT RUN; package.json has no lint script.
