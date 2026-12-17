# The morning roll

Mark a late arrival and watch the family message leave the queue.

Change S-102 from absent to late, enter the arrival time and save the roll. Try an explained absence or a second unexplained absence. Review the queue after saving. No messages leave this page. Reload to restore the initial roll.

HTML and JavaScript handle the interface and the checks. In a React and .NET application I’d keep edits in React, validate the full roll in .NET and recheck the latest attendance version before delivery. The local tool stores changes in memory. Run `node --test` from repo.
