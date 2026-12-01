import os
import hashlib
import argparse
import re
import json

def calculate_file_hash(file_path):
    sha256_hash = hashlib.sha256()
    with open(file_path, "rb") as f:
        data = f.read()
        sha256_hash.update(data)
    return sha256_hash.hexdigest()

def extract_offline_payload_paths(directory_path):
    """Return the filePaths of the payload binaries that belong in the appcache.

    Only payloads marked `offlineCache: true` in .github/payloads.yaml (copied
    into payloads/<id>/metadata.json by update_payloads.py) are cached, and
    only their default version. The appcache downloads all or nothing, so
    caching every payload (~45 MB) made it fragile; the rest still work online.

    Args:
        directory_path: The directory containing the payloads/ folder

    Returns:
        set: filePath strings, e.g. {"payloads/etahen/2.5B/etaHEN-2.5B.bin", ...}
    """
    payloads_dir = os.path.join(directory_path, "payloads")
    offline_paths = set()
    if not os.path.isdir(payloads_dir):
        return offline_paths

    for payload_id in sorted(os.listdir(payloads_dir)):
        metadata_path = os.path.join(payloads_dir, payload_id, "metadata.json")
        if not os.path.isfile(metadata_path):
            continue
        with open(metadata_path, "r") as f:
            metadata = json.load(f)
        if not metadata.get("offlineCache"):
            continue
        defaults = [v for v in metadata.get("versions", []) if v.get("isDefault")]
        if not defaults or not defaults[0].get("filePath"):
            print(f"WARNING: '{payload_id}' has offlineCache but no default version")
            continue
        offline_paths.add(defaults[0]["filePath"])

    # The elfldr build main.js runs inside the browser right after the kernel
    # exploit. It is not a payload_map version, so cache it explicitly.
    in_browser_elfldr = "payloads/elfldr/latest/elfldr-ps5.elf"
    if os.path.isfile(os.path.join(directory_path, in_browser_elfldr)):
        offline_paths.add(in_browser_elfldr)
    else:
        print(f"WARNING: {in_browser_elfldr} is missing; the jailbreak cannot load elfldr offline")

    return offline_paths

# Measured on a PS5 (2026-12-01): a 15.5 MB appcache installs and works
# offline, 19.5 MB stalls at 99% and fails. A failed appcache breaks offline
# use for everyone, so refuse to publish a manifest over this budget.
APPCACHE_BUDGET_BYTES = 16 * 1000 * 1000

# Never cached. Any byte change of a cached file changes the manifest, and on
# GitHub Pages (every deploy rotates every ETag) that makes each console
# download and store the whole cache again, so only what the page needs
# offline belongs in it:
# - payload_map.js: the full payload list changes with almost every payload
#   release; the page loads it from the network and falls back to the cached
#   payload_map_offline.js (offline payloads only).
# - test_refresh.html: a developer test page.
# - psfree/COPYING: a license text the page never loads.
# Under payloads/ only the binaries in extract_offline_payload_paths() are
# cached; metadata.json files are read by the build scripts only.
NEVER_CACHED = {"payload_map.js", "test_refresh.html", "psfree/COPYING"}


def generate_cache_manifest(directory_path, include_payloads=True):
    manifest = ["CACHE MANIFEST"]
    manifest.append("")
    
    # Payload binaries marked offlineCache (default version only)
    offline_paths = extract_offline_payload_paths(directory_path)
    
    # Sorted walk: identical input must always give identical manifest bytes
    for root, dirs, files in os.walk(directory_path):
        dirs.sort()
        files.sort()
        for file in files:
            lower_file = file.lower()
            if lower_file.endswith('.appcache') or lower_file.endswith('.manifest') or lower_file.endswith('.exe') or lower_file.endswith('.py'):
                continue
            file_path = os.path.join(root, file)

            if not include_payloads and 'payload' in root:
                continue
            
            # Compute relative path for manifest entry
            rel_path = os.path.relpath(file_path, directory_path)
            rel_path = rel_path.replace("\\", "/")
            
            if rel_path in NEVER_CACHED:
                continue

            # payloads/: only the offline binaries (default versions of
            # offlineCache payloads, plus the in-browser elfldr)
            if rel_path.startswith('payloads/') and rel_path not in offline_paths:
                continue
            
            file_hash = calculate_file_hash(file_path)
            
            if args.cloudflare_workaround and file == 'index.html':
                file_path = file_path.replace("index.html","")
                if file_path.isspace() or file_path == '':
                    file_path = '/'

            manifest_path = os.path.relpath(file_path, directory_path)
            if manifest_path.isspace() or manifest_path == '' or manifest_path == '.':
                manifest_path = '/'
                
            manifest_path = manifest_path.replace("\\","/")
            manifest.append(manifest_path + " #" + file_hash)

    manifest.append("")
    manifest.append("NETWORK:")
    manifest.append("*")

    return manifest


def manifest_total_bytes(directory_path, manifest):
    """Sum the sizes of every file the manifest lists."""
    total = 0
    for line in manifest:
        if " #" not in line:
            continue
        path = line.split(" #")[0]
        if path == "/":
            path = "index.html"
        total += os.path.getsize(os.path.join(directory_path, path))
    return total

def update_manifest_tag(directory_path, add_manifest):
    index_html_path = os.path.join(directory_path, "index.html")
    if not os.path.exists(index_html_path):
        print(f"Couldn't find 'index.html' in '{directory_path}'. Skipping manifest tag update.")
        return

    index_html_needs_updating = False
    html_tag_found = False

    with open(index_html_path, "r") as f:
        lines = f.readlines()
        for i, line in enumerate(lines):
            if line.startswith("<html"):
                html_tag_found = True
                if add_manifest and "manifest" not in line:
                    lines[i] = "<html manifest=\"cache.appcache\">\n"
                    index_html_needs_updating = True
                elif not add_manifest and "manifest" in line:
                    lines[i] = "<html>\n"
                    index_html_needs_updating = True
                break

    if not html_tag_found:
        print(f"<html> tag not found in '{index_html_path}'")
    
    if index_html_needs_updating:
        with open(index_html_path, "w") as f:
            f.writelines(lines)
            action = "Added" if add_manifest else "Removed"
            print(f"{action} manifest attribute in '{index_html_path}'")

def oswalk_with_depth_limit(directory_path, max_depth):
    initial_depth = directory_path.rstrip(os.path.sep).count(os.path.sep)
    for root, dirs, files in os.walk(directory_path):
        yield root, dirs, files
        current_depth = root.count(os.path.sep)
        relative_depth = current_depth - initial_depth
        if relative_depth >= max_depth:
            del dirs[:]

parser = argparse.ArgumentParser(description="Generate an appcache file.")
parser.add_argument("-d", "--directory-path", nargs='?', default=None,
                    help="The directory to generate the appcache for. (default: find index.html in the current directory, up to 3 deep)")
parser.add_argument("-cf", "--cloudflare-workaround", action="store_true",
                    help="Cloudflare responds with 308 redirect to root when fetching index.html. Causing the appcache to error out.")
parser.add_argument("--update-manifest-tag", action="store_true", default=True,
                    help="Toggle updating the manifest tag in the HTML file (default: True).")
parser.add_argument("--clean", action="store_true",
                    help="Remove the previously generated cache manifest file and the manifest attribute from the HTML file.")
args = parser.parse_args()

if args.directory_path is None:
    index_html_path = None
    for root, _, files in oswalk_with_depth_limit(os.getcwd(), 3):
        if 'index.html' in files:
            index_html_path = os.path.join(root, 'index.html')
            break
        
    if index_html_path is None:
        print("Couldn't find 'index.html' in the current directory or its subdirectories. Please provide a directory path with the -d flag.")
        exit(1)

    user_input = input(f"Found 'index.html' at '{os.path.dirname(index_html_path)}'. Do you want to use this directory? (y/n): ")

    if user_input.lower() != 'y':
        print("No directory path provided. Exiting.")
        exit(1)

    args.directory_path = os.path.dirname(index_html_path)

if args.update_manifest_tag:
    update_manifest_tag(args.directory_path, add_manifest=not args.clean)

if args.clean:
    output_path = os.path.join(args.directory_path, "cache.appcache")
    if os.path.exists(output_path):
        os.remove(output_path)
        print(f"Removed cache manifest: '{output_path}'")
else:
    cache_manifest = generate_cache_manifest(args.directory_path)

    total_bytes = manifest_total_bytes(args.directory_path, cache_manifest)
    print(f"AppCache size: {total_bytes / 1e6:.2f} MB (budget {APPCACHE_BUDGET_BYTES / 1e6:.1f} MB)")
    if total_bytes > APPCACHE_BUDGET_BYTES:
        print("ERROR: the appcache is over budget. A newer default version of an "
              "offlineCache payload probably grew. Remove offlineCache from a payload "
              "in .github/payloads.yaml (or pin an older default) and regenerate.")
        exit(1)

    output_path = os.path.join(args.directory_path, "cache.appcache")
    output_path = output_path.replace("\\","/")

    with open(output_path, "w", newline="\n") as manifest_file:
        manifest_file.write("\n".join(cache_manifest))

    print(f"Cache manifest generated in path: '{output_path}'")
