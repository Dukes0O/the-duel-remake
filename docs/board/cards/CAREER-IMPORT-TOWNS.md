# CAREER-IMPORT-TOWNS

Found while building SAVE-COPY-FILES. `createBudgetCareerExport` leaves out `townRecords`, so a career export with a
town is refused on import, and the Players menu import (`importBudgetCareer`) ignores `townRecords`, so loading a
laptop copy by hand would not bring back the towns. The recovery screen's **Load this copy** does bring them back.

Done when an export from the Players menu holds the towns and an import of it, or of a laptop copy, restores them.
