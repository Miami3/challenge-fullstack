# My answers to the questions:

## About you
### Tell us about one of your commercial projects with Node.js and/or Vue.js.
One of my main commercial projects was a cross-platform desktop application built with Electron (VueJS) and Node.js that controlled palm-scanning flows for a biometric identity verification product at KEYO. As a core developer and team lead, I guided a team of about ten people through the architecture and delivery, and we shipped about 20% ahead of schedule. My own focus was the communication layer between the desktop client, the sensor SDK and the backend, where I made sure data moved securely and reliably.

## Document versioning
### Detail how you would store several versioned novels.
The approach is a Git-like, content-addressed Merkle tree in which each paragraph is one stored item, scoped to one novel. A new version stores only the paragraphs that changed plus the small tree nodes above them. The live editor document is kept separately, so the current state opens fast.

### Core data model
1. Repository per novel. Every novel is its own-isolated namespace (novel_id). All tables are keyed or partitioned by it.
1. Structure. Book → Part → Chapter → Scene → Block, where a block is a paragraph, heading or scene break. Each structural node and each block has a stable ID, a UUID assigned by the editor (ProseMirror/Yjs node attributes). The ID survives edits and moves.
1. Blobs (block content). Each block’s content is stored as normalized rich-text JSON (text plus inline marks such as italics). It is NFC-normalized, hashed with BLAKE3 truncated to 128 bits, compressed with zstd and stored once. Identical content means the same hash, which means it is stored only once.
1. Tree nodes. A Chapter or Scene node is an ordered list of (block_id, blob_hash). A Part or Book node is an ordered list of (child_id, node_hash). A node’s own hash covers its children, which makes the whole thing a Merkle tree.
1. Commits (versions). Each commit records root_hash, parent_ids[], author, timestamp, kind (auto, named, milestone), label, and stats such as word count per chapter.
1. Refs. These are main, branches (for example copyedit-pass-1) and tags (for example sent-to-agent), each pointing at a commit.

### 1. Showing the novel in its current state
1. Read from live_docs: the materialized Yjs/ProseMirror document that the editor collaborates on. Loading it takes one row and needs no reconstruction.
1. That document is periodically checkpointed into a commit. The triggers are: the author is idle for N seconds, a session ends, the author saves a named version explicitly, or an editor’s pass finishes.
1. The checkpoint write path works like this:
- Serialize the doc into blocks, then normalize and hash them.
- Run INSERT ... ON CONFLICT DO NOTHING for blobs not yet stored.
- Rebuild only the changed nodes, bottom-up.
- Insert the commit.
- Move the ref with compare-and-swap (UPDATE refs SET commit_id=$new WHERE commit_id=$old) to avoid lost updates.

### 2. Showing the novel at any point in history

1. **By version:** take `commit.root_hash`, walk the tree, then batch-fetch all blobs in one query (`WHERE hash = ANY($1)`). A novel of about 3,000 blocks comes back in a few queries.
2. **By time:** find the latest commit on the branch with `created_at ≤ T`, using an index on `(novel_id, created_at)`.
3. **Caching is trivial** because everything is immutable. The root hash serves as both the cache key and the ETag, so a cached version can never go stale.
4. Named or milestone versions can optionally get a **pre-rendered snapshot**, for example for export, because those are the versions people open most.

## 3. Showing changes between two versions

1. **Tree diff first.** Compare the two Merkle trees top-down. Subtrees with equal hashes are skipped, so cost scales with how much changed, not with the size of the novel. This works for any two versions, adjacent or not, with no replay of the versions in between.
2. **Block matching by stable ID.** This classifies each block as added, deleted, modified (same ID, different hash) or **moved** (same ID, different position). Moved paragraphs and chapters show up as moves, not as a delete plus an insert.
3. **Within a modified block, diff word by word.** Character-level diffs are noisy for prose. Run Myers or diff-match-patch over word tokens, followed by a semantic cleanup pass. Tokenize with `Intl.Segmenter`, which also handles languages written without spaces.
4. **Formatting-only changes** (for example, a word made italic) are detected separately and shown as their own kind of change, so they aren't mistaken for text edits.
5. **Three-way diff and merge** for branches: find the merge base (the lowest common ancestor in the commit graph), then merge block by block. Conflicts arise only when both sides changed the same block.

## 4. Disk space efficiency

1. **Structural sharing.** A typical autosave that touches 3 paragraphs in one scene stores 3 small blobs, one scene node, one chapter node and one root node, about **2–6 KB**. A full snapshot is about **0.5 MB** for a 90k-word English novel, roughly double for Cyrillic. That is about 100× less.
2. **A zstd dictionary per novel**, trained on its own text. Paragraph-sized blobs of about 200 bytes compress poorly on their own; with a dictionary they shrink 2–4× more.
3. **Packing cold history** (like `git gc`). Blobs older than X days go into compressed pack files, which can live in object storage. Each one is **delta-encoded against the previous version of the same `block_id`**. Stable IDs give the perfect delta base, unlike Git, which has to guess one. An index maps each hash to its pack and offset.
4. **Version thinning** (like Time Machine). Keep every autosave for 24 hours, one per hour for a week, one per day for a month, then one per week. Named versions, milestones and merge commits are kept forever.
5. **Garbage collection.** Mark from all retained commits, sweep unreferenced blobs and nodes, and allow a grace period before anything is actually deleted.
6. **Live editing is kept out of the version store.** Keystroke-level CRDT operations stay in the op log and `live_docs`. Only checkpoints become versions.

## 5. Trade-offs and mitigations

1. **Tree-node overhead dominates small edits.** A chapter node with 100 entries is about 3–5 KB, more than the changed text itself. *Mitigations:* use scenes as an intermediate level (about 20 blocks each), shorten hashes to 16 bytes, and delta-encode nodes in packs.
2. **A one-character edit rewrites the whole paragraph blob**
