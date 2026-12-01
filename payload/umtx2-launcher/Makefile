# Build the UMTX2 Launcher payload with the PS5 Payload SDK
# (https://github.com/ps5-payload-dev/sdk):
#
#   PS5_PAYLOAD_SDK=/path/to/ps5-payload-sdk make
#
# The SDK's clang wrapper needs LLVM's clang and lld on PATH. The built ELF is
# committed to the site (document/en/ps5/payloads/umtx2-launcher/); CI never
# builds it.

ifdef PS5_PAYLOAD_SDK
    include $(PS5_PAYLOAD_SDK)/toolchain/prospero.mk
else
    $(error PS5_PAYLOAD_SDK is undefined)
endif

VERSION := 1.0
ELF     := umtx2-launcher.elf
DEST    := ../../document/en/ps5/payloads/umtx2-launcher/$(VERSION)

CFLAGS  := -Wall -Werror -O2
# Content-derived build ID: the same sources always give the same ELF, so the
# committed binary can be checked by rebuilding it.
LDFLAGS := -Wl,--build-id=md5
LDADD   := -lSceIpmi -lSceAppInstUtil

all: $(ELF)

$(ELF): main.c assets/param.json assets/icon0.png
	$(CC) $(CFLAGS) $(LDFLAGS) -o $@ main.c $(LDADD)
	$(STRIP) $@

install: $(ELF)
	mkdir -p $(DEST)
	cp $(ELF) $(DEST)/$(ELF)

clean:
	rm -f $(ELF)

.PHONY: all install clean
