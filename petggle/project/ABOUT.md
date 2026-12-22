# Breed directory and pet care quiz builder

I built this directory to keep a pet owner’s shortlist intact while they read a profile. An editor can change a breed’s energy level once, then see it in the filters, profile and search description.

## Try the directory

1. Choose **Dog** and **High** energy. Open **Australian Kelpie** and use the browser’s Back button. The two matching breeds remain. The current URL carries the filters and any selected breed.
2. Open the Kelpie again. Read the guide, answer the quiz and select **Check answers**. Each answer includes a reason. **Try again** clears the score.
3. Open **Quiz builder**. Change the energy level, edit a question or add one. Supply two distinct answers, select the correct one and explain why. Try the quiz in the preview.
4. Select **Save changes**. Open **Page checks** to inspect the saved search description and copy the FAQ data. **Download Strapi JSON** saves the editable fields for the selected breed. Return to the directory to see how the changed energy level affects the results.
5. To start again, select the breed in **Quiz builder**, choose **Restore original** and save. Switching breeds retains unfinished edits in memory. Saved changes stay in session storage for the current tab where available. A new tab opens its own copy.

## How the content fits together

The static site reads [six breed records](repo/breeds.json) in the flattened format of the [Strapi v5 REST API](https://docs.strapi.io/cms/api/rest). The [breed collection](repo/strapi/src/api/breed/content-types/breed/schema.json) holds the guide, photo, filter values and one [quiz](repo/strapi/src/components/care/quiz.json). Each quiz has one to ten repeatable [questions](repo/strapi/src/components/care/question.json). The schemas follow [Strapi’s model definitions](https://docs.strapi.io/cms/backend-customization/models). The browser reads only local files. No live CMS account, write request or API key is needed.

The download contains a JSON object with the editable fields under `data`. An integration would use the destination breed’s own document ID and permissions. The local IDs belong only to this directory.

The profile sets a title, description and canonical URL without the search filters. It builds [FAQPage](https://schema.org/FAQPage) JSON-LD from the same saved answers that visitors can expand under **Care questions**. The quiz editor keeps incomplete changes out of that data.

## Performance checklist

The browser checks the selected photo against 100 KiB and the two JavaScript modules together against 60 KiB, using encoded sizes from Resource Timing. Missing measurements show **Unknown**. It also compares declared and intrinsic image dimensions, checks the document head for blocking scripts and tests for horizontal overflow at the current width. **Run checks again** repeats the checks after resizing.

I chose the size limits for this project. The count describes these five checks only. A [Lighthouse performance score](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring) requires a separate run.

## Verification

Serve the site over HTTP and open `petggle/project/`. From this folder run `node --test repo/library.test.mjs` with Node.js 20 or later. The [tests](repo/library.test.mjs) import the same [functions](repo/library.mjs) as the browser. See [sources and credits](../SOURCES.md) for the six guides and photographs.
