#include "http_static_transfer.h"
#include <algorithm>
#include <cassert>
#include <vector>
#include <cstdio>
using namespace HttpStaticTransfer;
struct Reader {
    std::vector<uint8_t> data;
    size_t pos=0;
    size_t read(uint8_t* p,size_t n) {
        n=std::min(n,data.size()-pos);
        std::copy_n(data.begin()+pos,n,p);pos+=n;return n;
    }
};
struct Writer {
    std::vector<uint8_t> data;
    size_t cap=512, disconnect=999999, calls=0, zeros=0;
    bool connected(){return data.size()<disconnect;}
    size_t write(const uint8_t* p,size_t n){
        ++calls;if(zeros){--zeros;return 0;}
        n=std::min(n,cap);n=std::min(n,disconnect-data.size());
        data.insert(data.end(),p,p+n);return n;
    }
};
int main(){
    unsigned cases=0;
    for(size_t size: {size_t(0),size_t(1),size_t(511),size_t(512),size_t(513),size_t(29469),size_t(95354)})
    for(size_t cap: {size_t(1),size_t(7),size_t(511),size_t(512)}){
        Reader r;for(size_t i=0;i<size;++i)r.data.push_back(uint8_t(i*73));
        Writer w;w.cap=cap;w.zeros=3;uint32_t t=0;
        auto result=transfer(r,w,size,[&]{return t;},[&]{++t;},200000);
        assert(result.status==Status::Complete && result.sent==size && w.data==r.data);++cases;
    }
    {Reader r;r.data.resize(100);Writer w;uint32_t t=0;auto x=transfer(r,w,101,[&]{return t;},[&]{++t;});assert(x.status==Status::ReadFailed && x.sent==100);++cases;}
    {Reader r;r.data.resize(1000);Writer w;w.disconnect=300;uint32_t t=0;auto x=transfer(r,w,1000,[&]{return t;},[&]{++t;});assert(x.status==Status::Disconnected && x.sent==300);++cases;}
    {Reader r;r.data.resize(100);Writer w;w.cap=0;uint32_t t=UINT32_MAX-2;auto x=transfer(r,w,100,[&]{return t;},[&]{++t;},10);assert(x.status==Status::Timeout && x.sent==0);++cases;}
    printf("PASS static transfer: %u cases\n",cases);
}
