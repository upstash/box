# @upstash/box-pi

## 0.1.21

### Patch Changes

- Updated dependencies [d1804bf]
- Updated dependencies [004ed3b]
  - @upstash/box@0.8.4

## 0.1.20

### Patch Changes

- Updated dependencies [dc8d3a0]
  - @upstash/box@0.8.3

## 0.1.19

### Patch Changes

- Updated dependencies [3b4b24c]
  - @upstash/box@0.8.2

## 0.1.18

### Patch Changes

- Updated dependencies [87f2c45]
  - @upstash/box@0.8.1

## 0.1.17

### Patch Changes

- Updated dependencies [f459f66]
- Updated dependencies [170dd8b]
- Updated dependencies [3e845e1]
  - @upstash/box@0.8.0

## 0.1.16

### Patch Changes

- Updated dependencies [19ff023]
- Updated dependencies [e2d6d7a]
  - @upstash/box@0.7.10

## 0.1.15

### Patch Changes

- Updated dependencies [e636b20]
  - @upstash/box@0.7.9

## 0.1.14

### Patch Changes

- Updated dependencies [5d2619a]
- Updated dependencies [f12ace8]
  - @upstash/box@0.7.8

## 0.1.13

### Patch Changes

- Updated dependencies [77e75e5]
  - @upstash/box@0.7.7

## 0.1.12

### Patch Changes

- Updated dependencies [1a09289]
- Updated dependencies [1a09289]
- Updated dependencies [8fed971]
- Updated dependencies [1a09289]
  - @upstash/box@0.7.6

## 0.1.11

### Patch Changes

- Updated dependencies [063b99b]
  - @upstash/box@0.7.5

## 0.1.10

### Patch Changes

- Updated dependencies [7e6feb5]
  - @upstash/box@0.7.4

## 0.1.9

### Patch Changes

- Updated dependencies [9280c56]
  - @upstash/box@0.7.3

## 0.1.8

### Patch Changes

- Updated dependencies [7cbc6f2]
  - @upstash/box@0.7.2

## 0.1.7

### Patch Changes

- Updated dependencies [b840209]
- Updated dependencies [cc370f8]
  - @upstash/box@0.7.1

## 0.1.6

### Patch Changes

- Updated dependencies [b91e466]
- Updated dependencies [677ca08]
- Updated dependencies [b91e466]
- Updated dependencies [e81759e]
  - @upstash/box@0.7.0

## 0.1.5

### Patch Changes

- Updated dependencies [a419844]
  - @upstash/box@0.6.3

## 0.1.4

### Patch Changes

- Updated dependencies [7fda346]
  - @upstash/box@0.6.2

## 0.1.3

### Patch Changes

- baea666: adds zod as a direct dependency. `pi install` skips peer dependencies, so @upstash/box's zod peer was never installed and the extension failed to load with "Cannot find module 'zod/v3'".

## 0.1.2

### Patch Changes

- 7987437: widens the pi-coding-agent peer range to >=0.79.0 <1.0.0 (npm install failed with ERESOLVE next to Pi >= 0.80), adds a gallery image to the pi manifest, and simplifies the README
- Updated dependencies [b55d832]
  - @upstash/box@0.6.1

## 0.1.1

### Patch Changes

- Updated dependencies [3890689]
  - @upstash/box@0.6.0

## 0.1.0

### Minor Changes

- fb3b733: Initial release of the Upstash Box extension for the Pi coding agent. The agent
  runs locally while `bash`, file I/O, and search execute inside a remote Box:
  one box per Pi session (idle-paused, reattached on resume, reaped when the
  session is deleted), per-session GitHub branch sync with automatic pushes,
  `/sandbox` `/github` `/compare` `/merge` `/pr` commands, and a `preview_url`
  tool with basic-auth protected preview links. Launch with `pi --box`.
