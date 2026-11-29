#pragma once
#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include "release_version_policy.h"
namespace ReleaseAuthorization {
struct Artifact { uint32_t size; uint8_t digest[32]; };
struct Claim { char firmware[33], web[33]; bool experimental; Artifact image, manifest; };
inline bool line(const char*& p, const char* end, char* out, size_t cap) {
    size_t n=0; while(p<end && *p!='\n') { if(n+1>=cap || *p<32 || *p>126) return false; out[n++]=*p++; }
    if(p==end) return false;
    ++p; out[n]=0; return true;
}
inline bool artifact(const char*& p,const char* end,const char* name,uint32_t limit,bool optional,Artifact& a) {
    char buf[110]; if(!line(p,end,buf,sizeof(buf))) return false;
    size_t n=strlen(name); if(strncmp(buf,name,n)||buf[n]!=':') return false;
    const char* q=buf+n+1; a={}; if(optional && !strcmp(q,"-")) return true;
    if(!ReleaseVersionPolicy::number(q,a.size)||!a.size||a.size>limit||*q++!=':'||strlen(q)!=64) return false;
    for(size_t i=0;i<32;++i){ uint8_t v=0; for(int j=0;j<2;++j){char c=*q++; if(c>='0'&&c<='9') v=(v<<4)|(c-'0'); else if(c>='a'&&c<='f') v=(v<<4)|(c-'a'+10); else return false;} a.digest[i]=v; }
    return true;
}
// The complete canonical Python payload is hashed verbatim, never reserialized.
inline bool parse(const char* p,size_t len,Claim& c){
    c={}; if(!p||!len||len>800) return false; const char* end=p+len; char buf[33];
    if(!line(p,end,buf,sizeof(buf))||strcmp(buf,"WORDCLOCK-RELEASE-AUTH-V1")||!line(p,end,buf,sizeof(buf))||strcmp(buf,"d1")||!line(p,end,buf,sizeof(buf))||strcmp(buf,"1")) return false;
    ReleaseVersionPolicy::Version release{},fw{},web{};
    if(!line(p,end,buf,sizeof(buf))||!ReleaseVersionPolicy::parse(buf,release)||!line(p,end,buf,sizeof(buf))) return false;
    if(strcmp(buf,"stable")&&strcmp(buf,"development")) return false;
    c.experimental=!strcmp(buf,"development"); if(c.experimental!=release.development) return false;
    if(!line(p,end,c.firmware,sizeof(c.firmware))||!line(p,end,c.web,sizeof(c.web))||!ReleaseVersionPolicy::parse(c.web,web,true)) return false;
    const bool hasFw=strcmp(c.firmware,"-")!=0;
    if(hasFw&&(!ReleaseVersionPolicy::parse(c.firmware,fw)||fw.development!=c.experimental)) return false;
    Artifact sig{},zip{},notes{};
    return artifact(p,end,"firmware",1044464,!hasFw,c.image)&&artifact(p,end,"firmwareSignature",256,!hasFw,sig)&&
        (hasFw ? c.image.size>=12288&&sig.size==256 : !c.image.size&&!sig.size)&&
        artifact(p,end,"webManifest",4096,false,c.manifest)&&artifact(p,end,"web",393216,false,zip)&&artifact(p,end,"notes",32768,false,notes)&&p==end;
}
}
