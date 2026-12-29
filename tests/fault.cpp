#include <chrono>
#include <iostream>
#include <string>
#include <thread>
int main() {
  int v, t, i;
  std::cin >> v >> t >> i;
  if (i == 0)
    std::this_thread::sleep_for(std::chrono::seconds(10));
  if (i == 1)
    return 2;
  if (i == 2)
    std::cout << "bad" << std::endl;
  if (i == 3)
    std::cout << "-1 0 0 0 0 0" << std::endl;
  if (i == 4)
    std::cout << std::string(600, 'x') << std::endl;
}
