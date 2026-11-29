#pragma once
#include <cstdint>
#include <map>
#include <vector>
#include <string>
#include <cstring>
struct File { std::vector<uint8_t>* p=nullptr; size_t pos=0; bool fail=false; explicit operator bool()const{return p!=nullptr;} size_t size()const{return p?p->size():0;} int read(uint8_t* x,size_t n){if(!p||pos+n>p->size())return -1;memcpy(x,p->data()+pos,n);pos+=n;return int(n);} size_t write(const uint8_t* x,size_t n){if(!p||fail)return 0;p->assign(x,x+n);return n;} void flush(){} void close(){p=nullptr;} };
struct MockFS { std::map<std::string,std::vector<uint8_t>> files; bool failWrite=false,failRename=false; bool exists(const char* n){return std::string(n)=="/config"||files.count(n);} bool mkdir(const char*){return true;} File open(const char* n,const char* mode){File f;if(*mode=='w'){files[n].clear();f.p=&files[n];f.fail=failWrite;}else if(files.count(n))f.p=&files[n];return f;} bool rename(const char* a,const char* b){if(failRename||!files.count(a))return false;files[b]=files[a];files.erase(a);return true;} bool remove(const char* n){return files.erase(n)>0;} };
extern MockFS LittleFS;
