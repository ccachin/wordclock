#pragma once
#include <stddef.h>
#include <stdint.h>

namespace HttpStaticTransfer {
enum class Status : uint8_t { Complete, ReadFailed, Disconnected, Timeout, WriteFailed };
struct Result { size_t sent; Status status; };
// One small bounded buffer. Never resend bytes accepted by the socket.
template<class Reader, class Writer, class Clock, class Pause>
Result transfer(Reader& reader, Writer& writer, size_t expected, Clock now, Pause pause,
                uint32_t timeout = 10000) {
    uint8_t buffer[512];
    size_t sent = 0;
    const uint32_t start = now();
    while (sent < expected) {
        if (!writer.connected()) return {sent, Status::Disconnected};
        if (uint32_t(now()-start) >= timeout) return {sent, Status::Timeout};
        const size_t remaining = expected-sent;
        const size_t want = remaining < sizeof(buffer) ? remaining : sizeof(buffer);
        const auto got = reader.read(buffer, want);
        if (got <= 0 || size_t(got) > want) return {sent, Status::ReadFailed};
        size_t offset = 0;
        while (offset < size_t(got)) {
            if (!writer.connected()) return {sent, Status::Disconnected};
            if (uint32_t(now()-start) >= timeout) return {sent, Status::Timeout};
            const size_t requested = size_t(got)-offset;
            const size_t n = writer.write(buffer+offset, requested);
            if (n > requested) return {sent, Status::WriteFailed};
            offset += n; sent += n;
            pause();
        }
    }
    return {sent, Status::Complete};
}
}
