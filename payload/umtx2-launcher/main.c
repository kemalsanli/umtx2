/* UMTX2 Launcher: adds a UMTX2 tile to the PS5 Media tab that opens the
   UMTX2 host in the web browser.

   Copyright (C) 2026 Kemal Sanlı

   The app installation approach comes from ftpsrv's install-ps5.c by
   John Törnblom (https://github.com/ps5-payload-dev/ftpsrv). The Media
   category and comparing the installed files before rewriting them follow
   Payload Manager's app_installer.c by itsPLK
   (https://github.com/itsPLK/ps5-payload-manager).

   This program is free software; you can redistribute it and/or modify it
   under the terms of the GNU General Public License as published by the
   Free Software Foundation; either version 3, or (at your option) any
   later version.

   This program is distributed in the hope that it will be useful,
   but WITHOUT ANY WARRANTY; without even the implied warranty of
   MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
   GNU General Public License for more details.

   You should have received a copy of the GNU General Public License
   along with this program; see the file LICENSE. If not, see
   <http://www.gnu.org/licenses/>.  */

#include <errno.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include <fcntl.h>
#include <unistd.h>

#include <sys/stat.h>

#include <ps5/kernel.h>
#include <ps5/klog.h>


#define TITLE_ID   "UMTX00001"
#define APP_DIR    "/user/app/" TITLE_ID
#define SYS_DIR    APP_DIR "/sce_sys"
#define PARAM_PATH SYS_DIR "/param.json"
#define ICON_PATH  SYS_DIR "/icon0.png"


#define INCASSET(name, file)			\
  __asm__(".section .rodata\n"			\
	  ".global " #name "\n"			\
	  ".global " #name "_end\n"		\
	  ".global " #name "_size\n"		\
	  ".align 16\n"				\
	  #name ":\n"				\
	  ".incbin \"" file "\"\n"		\
	  #name "_end:\n"			\
	  #name "_size:\n"			\
	  ".quad " #name "_end - " #name "\n"	\
	  ".previous\n");			\
  extern const uint8_t name[];			\
  extern const size_t name##_size;

INCASSET(param_json, "assets/param.json");
INCASSET(icon0_png, "assets/icon0.png");


int sceAppInstUtilInitialize(void);
int sceAppInstUtilTerminate(void);
int sceAppInstUtilAppInstallAll(void*);


typedef struct notify_request {
  char reserved[45];
  char message[3075];
} notify_request_t;

int sceKernelSendNotificationRequest(int device, notify_request_t* req,
                                     size_t size, int blocking);


static void
notify(const char* msg) {
  notify_request_t req;

  memset(&req, 0, sizeof(req));
  snprintf(req.message, sizeof(req.message), "%s", msg);
  klog_printf("[umtx2-launcher] notify: %s\n", msg);
  sceKernelSendNotificationRequest(0, &req, sizeof(req), 0);
}


/* 1 when the file at path differs from (or lacks) the expected bytes */
static int
differs(const char* path, const uint8_t* data, size_t size) {
  struct stat st;
  uint8_t* buf;
  FILE* f;
  int diff;

  if(stat(path, &st) || (size_t)st.st_size != size) {
    return 1;
  }
  if(!(f=fopen(path, "rb"))) {
    return 1;
  }
  if(!(buf=malloc(size))) {
    fclose(f);
    return 1;
  }
  diff = fread(buf, 1, size, f) != size || memcmp(buf, data, size);
  free(buf);
  fclose(f);

  return diff;
}


/* Explicit 0644: the loader's umask must not decide the app's file modes */
static int
write_file(const char* path, const uint8_t* data, size_t size) {
  size_t done = 0;
  ssize_t n;
  int fd;

  if((fd=open(path, O_WRONLY | O_CREAT | O_TRUNC, 0644)) < 0) {
    return -1;
  }
  while(done < size) {
    if((n=write(fd, data + done, size - done)) <= 0) {
      close(fd);
      return -1;
    }
    done += (size_t)n;
  }
  fchmod(fd, 0644);

  return close(fd);
}


static int
make_dir(const char* path) {
  if(mkdir(path, 0755) && errno != EEXIST) {
    return -1;
  }
  return 0;
}


/* Undo a failed first install, so the next run starts clean instead of
   finding matching files and reporting the app as already installed. */
static void
remove_app_files(void) {
  unlink(PARAM_PATH);
  unlink(ICON_PATH);
  rmdir(SYS_DIR);
  rmdir(APP_DIR);
}


/* sceAppInstUtilAppInstallTitleDir is not exported on every firmware:
   resolve it by NID and fall back to installing all pending apps. */
static int
install_app(void) {
  int (*install_title_dir)(const char*, const char*, void*) = 0;
  uint32_t handle;

  if(!kernel_dynlib_handle(-1, "libSceAppInstUtil.sprx", &handle)) {
    install_title_dir = (void*)kernel_dynlib_resolve(-1, handle, "Wudg3Xe3heE");
  }
  if(install_title_dir) {
    return install_title_dir(TITLE_ID, "/user/app/", 0);
  }

  return sceAppInstUtilAppInstallAll(0);
}


int
main(void) {
  struct stat st;
  int existed;
  int same;
  char msg[128];
  int err;

  existed = !stat(APP_DIR, &st);
  same = existed &&
    !differs(PARAM_PATH, param_json, param_json_size) &&
    !differs(ICON_PATH, icon0_png, icon0_png_size);
  klog_printf("[umtx2-launcher] app dir exists: %d, files match: %d\n", existed, same);

  if((err=sceAppInstUtilInitialize())) {
    snprintf(msg, sizeof(msg), "UMTX2: install service failed (0x%08X)", err);
    notify(msg);
    return -1;
  }

  if(!same &&
     (make_dir(APP_DIR) || make_dir(SYS_DIR) ||
      write_file(PARAM_PATH, param_json, param_json_size) ||
      write_file(ICON_PATH, icon0_png, icon0_png_size))) {
    snprintf(msg, sizeof(msg), "UMTX2: could not write the app files (errno %d)", errno);
    if(!existed) {
      remove_app_files();
    }
    sceAppInstUtilTerminate();
    notify(msg);
    return -1;
  }

  /* Install even when the files already match: the tile may have been
     removed from the home screen while the files stayed. */
  err = install_app();
  klog_printf("[umtx2-launcher] install returned 0x%08X\n", err);
  sceAppInstUtilTerminate();

  if(err) {
    if(!existed) {
      remove_app_files();
    }
    snprintf(msg, sizeof(msg), "UMTX2: could not add to Media (0x%08X)", err);
    notify(msg);
    return -1;
  }

  /* Same files: the tile was there, or this run restored it after it was
     removed from the home screen; the install call cannot tell which. */
  if(same) {
    notify("UMTX2 is in Media");
  } else if(existed) {
    notify("UMTX2 in Media was updated");
  } else {
    notify("UMTX2 was added to Media");
  }

  return 0;
}
