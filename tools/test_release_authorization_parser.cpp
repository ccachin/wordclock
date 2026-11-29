#include "release_authorization.h"
#include <iostream>
#include <iterator>
#include <cstdio>
#include <string>
int main() {
    std::string input((std::istreambuf_iterator<char>(std::cin)),std::istreambuf_iterator<char>());
    ReleaseAuthorization::Claim c{};
    if(!ReleaseAuthorization::parse(input.data(),input.size(),c)) return 1;
    std::printf("%s|%s|%d|%u|",c.firmware,c.web,int(c.experimental),unsigned(c.image.size));
    for(uint8_t v:c.image.digest) std::printf("%02x",unsigned(v));
    std::printf("|%u|",unsigned(c.manifest.size));
    for(uint8_t v:c.manifest.digest) std::printf("%02x",unsigned(v));
    std::puts("");
}
