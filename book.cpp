// Educational single-symbol limit book. Prices in cents, quantity in shares.
// g++ -std=c++17 -O2 book.cpp -o book && ./book > replay.json
#include <algorithm>
#include <cassert>
#include <deque>
#include <functional>
#include <iostream>
#include <map>
#include <string>
#include <vector>

struct Order { int id, price, qty; };
struct Fill { int maker, price, qty; };
struct Book {
    using Queue = std::deque<Order>;
    std::map<int, Queue, std::greater<int>> bids;
    std::map<int, Queue> asks;
    std::vector<Fill> fills;

    template<class Levels, class Cross>
    void match(Order& incoming, Levels& levels, Cross crosses) {
        while (incoming.qty && !levels.empty()) {
            auto best = levels.begin();
            if (!crosses(incoming.price, best->first)) break;
            auto& q = best->second;
            auto& maker = q.front();
            int size = std::min(maker.qty, incoming.qty);
            fills.push_back({maker.id, maker.price, size});
            incoming.qty -= size;
            maker.qty -= size;
            if (!maker.qty) q.pop_front();
            if (q.empty()) levels.erase(best);
        }
    }
    void submit(bool buy, Order order) {
        assert(order.qty > 0 && order.price > 0);
        fills.clear();
        if (buy) {
            match(order, asks, std::greater_equal<int>{});
            if (order.qty) bids[order.price].push_back(order);
        } else {
            match(order, bids, std::less_equal<int>{});
            if (order.qty) asks[order.price].push_back(order);
        }
        assert(bids.empty() || asks.empty() || bids.begin()->first < asks.begin()->first);
    }
    template<class Levels>
    bool remove(Levels& levels, int id) {
        for (auto level=levels.begin(); level!=levels.end(); ++level) {
            auto& q=level->second;
            for (auto it=q.begin(); it!=q.end(); ++it) {
                if (it->id != id) continue;
                q.erase(it);
                if (q.empty()) levels.erase(level);
                return true;
            }
        }
        return false;
    }
    bool cancel(int id) {
        fills.clear();
        return remove(bids,id) || remove(asks,id);
    }
};

template<class Levels> void printSide(const Levels& side) {
    std::cout << "[";
    bool first=true;
    for (const auto& level:side) for (const auto& o:level.second) {
        if (!first) std::cout << ",";
        first=false;
        std::cout << "[" << o.id << "," << o.price << "," << o.qty << "]";
    }
    std::cout << "]";
}
int main() {
    Book b;
    std::cout << "[";
    auto snapshot=[&](const std::string& action) {
        static bool first=true;
        if (!first) std::cout << ",\n";
        first=false;
        std::cout << "{\"action\":\"" << action << "\",\"bids\":";
        printSide(b.bids);
        std::cout << ",\"asks\":";
        printSide(b.asks);
        std::cout << ",\"fills\":[";
        bool comma=false;
        for (auto f:b.fills) {
            if (comma) std::cout << ",";
            comma=true;
            std::cout << "[" << f.maker << "," << f.price << "," << f.qty << "]";
        }
        std::cout << "]}";
    };
    auto add=[&](bool buy, int id, int price, int qty) {
        b.submit(buy,{id,price,qty});
        snapshot(std::string(buy?"Buy":"Sell")+" #"+std::to_string(id)+" · "+std::to_string(qty)+" shares at "+std::to_string(price)+"¢");
    };
    add(true,1,995,80);
    add(true,2,998,40);
    add(false,3,1005,90);
    add(false,4,1001,50);
    add(false,5,1001,60);
    add(true,6,1002,70);
    assert(b.fills.size()==2 && b.fills[0].maker==4 && b.fills[1].maker==5);
    assert(b.asks.at(1001).front().qty==40);
    add(true,7,1006,150);
    assert(b.fills.size()==2 && b.fills[1].price==1005 && b.bids.at(1006).front().qty==20);
    bool ok=b.cancel(2);
    assert(ok && !b.bids.count(998));
    snapshot("Cancel buy #2");
    add(false,8,995,65);
    assert(b.fills.size()==2 && b.fills[0].price==1006 && b.bids.at(995).front().qty==35);
    add(false,9,995,35);
    assert(b.bids.empty() && b.asks.empty());
    std::cout << "]\n";
}
