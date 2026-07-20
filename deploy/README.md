# systemd deployment

The production build is served by a dedicated, unprivileged Nginx process on
port `2625`.

After application changes:

```sh
npm run build
sudo systemctl restart abcgap.service
```

Useful operations:

```sh
systemctl status abcgap.service
journalctl -u abcgap.service -f
sudo systemctl reload abcgap.service
```

To reinstall the unit after changing `abcgap.service`:

```sh
sudo install -m 0644 deploy/abcgap.service /etc/systemd/system/abcgap.service
sudo systemctl daemon-reload
sudo systemctl restart abcgap.service
```
