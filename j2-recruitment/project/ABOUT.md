# Clean architecture API explorer

I built this tool to check whether changing one customer’s refund approval limit affects another customer. It also shows how I’d review an AI-generated C# change before accepting it.

## Trace a refund

1. The opening request checks $200.01 against customer A’s $200 limit. Enter 200 and select **Run request**. Standard review still requires a person.
2. Choose **PUT · Change approval limit**. Keep A and Administrator selected, then run the request with 250.00. Only A’s limit changes.
3. Choose **POST · Check a refund** and enter 200.01. Run it for A and then B. A gets standard review and B still needs senior review.
4. Choose **GET · Read approval limit** to inspect the stored value. Expand **Entity Framework query** and **Response body** to follow the lookup.
5. Try a change as Reviewer or Outside admin. Both return 403. Signed out returns 401. Entering 200.001 while signed in returns 400. These requests stop before data access.

The top row shows the last result and both stored limits so you can compare customers. The response body shows what the caller receives. **Reset all** restores the original state.

## Review generated C#

Run the tests against each draft. The first sends a refund exactly at the limit to senior review. The second assumes every customer has a $200 limit. The revision uses the selected customer’s limit and a strict greater-than comparison.

Each test run starts from separate records. The checklist records the reviewer’s judgement. A failed test blocks sign-off even if every box is ticked. Switching drafts clears the review.

## Implementation and tests

The [API and service](repo/explorer.mjs) use integer cents. The API validates decimal text. The service checks customer and role before calling the repository and applying the refund rule. A and B are local records in the current tab. The tool sends no refunds and connects to no external service.

The [review code](repo/review.mjs) pairs each displayed C# condition with its JavaScript equivalent. The browser runs those functions. The Entity Framework and parameterised SQL views describe a database implementation with a clustered primary key on CustomerId. The plan notes are checks to perform in SQL Server.

Serve the directory over HTTP and open the project page. From this directory, run `node --test repo/explorer.test.mjs` with Node.js 24. The [tests](repo/explorer.test.mjs) check validation, access, refund routing, isolated updates and all three drafts. They also execute the displayed SQL with bound parameters against an in-memory SQLite database to verify row selection.
